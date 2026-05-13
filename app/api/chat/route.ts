import { NextRequest } from 'next/server'
import { v4 as uuid } from 'uuid'
import { ensureInitialized } from '@/lib/db/seed'
import { query, run } from '@/lib/db/index'
import { getProvider } from '@/lib/providers/index'
import { executeTool } from '@/lib/tools/executor'
import { SYSTEM_PROMPT } from '@/lib/system-prompt'
import type { Provider, StoredMessage, StoredToolBlock, ToolResultData } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  await ensureInitialized()

  const { conversationId, message, provider } = (await req.json()) as {
    conversationId: string
    message: string
    provider: Provider
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        // Save user message
        const userMsgId = uuid()
        await run(
          `INSERT INTO messages (id, conversation_id, role, text_content, created_at) VALUES (?,?,?,?,CURRENT_TIMESTAMP)`,
          [userMsgId, conversationId, 'user', message],
        )

        // Update conversation updated_at and set title from first message
        const convRows = await query<{ title: string }>(
          `SELECT title FROM conversations WHERE id = ?`,
          [conversationId],
        )
        if (convRows[0]?.title === 'New conversation') {
          const title = message.length > 60 ? message.slice(0, 57) + '…' : message
          await run(`UPDATE conversations SET title=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`, [title, conversationId])
        } else {
          await run(`UPDATE conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?`, [conversationId])
        }

        // Load full message history for context
        const storedMessages = await query<StoredMessage>(
          `SELECT * FROM messages WHERE conversation_id=? ORDER BY created_at ASC`,
          [conversationId],
        )

        // Build assistant message state
        let textAccum = ''
        const toolBlocksAccum: StoredToolBlock[] = []
        const pendingToolCallIds: Map<string, string> = new Map() // id → name

        const aiProvider = getProvider(provider)

        for await (const event of (aiProvider as any).stream({
          messages: [],
          storedMessages,
          systemPrompt: SYSTEM_PROMPT,
          onToolCall: async (id: string, name: string, input: Record<string, unknown>): Promise<ToolResultData> => {
            pendingToolCallIds.set(id, name)
            const data = await executeTool(name, input)
            toolBlocksAccum.push({ id, name, input, result: data })
            return data
          },
        })) {
          switch (event.type) {
            case 'text':
              textAccum += event.delta
              send({ type: 'text_delta', delta: event.delta })
              break
            case 'tool_call':
              send({ type: 'tool_call', toolCallId: event.id, toolName: event.name })
              break
            case 'tool_result':
              send({ type: 'tool_result', toolCallId: event.id, toolName: pendingToolCallIds.get(event.id) ?? event.id, data: event.data })
              break
            case 'done':
              // Save assistant message to DB
              const assistantMsgId = uuid()
              await run(
                `INSERT INTO messages (id, conversation_id, role, text_content, tool_blocks, created_at) VALUES (?,?,?,?,?,CURRENT_TIMESTAMP)`,
                [
                  assistantMsgId,
                  conversationId,
                  'assistant',
                  textAccum,
                  toolBlocksAccum.length > 0 ? JSON.stringify(toolBlocksAccum) : null,
                ],
              )
              send({ type: 'done' })
              break
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        send({ type: 'error', message: msg })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
