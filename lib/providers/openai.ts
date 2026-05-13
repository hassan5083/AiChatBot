import OpenAI from 'openai'
import { toOpenAITools } from '@/lib/tools/definitions'
import type { AIProvider, AIProviderOptions, StreamEvent } from './base'
import type { StoredMessage, StoredToolBlock } from '@/lib/types'

type OAIMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam

function buildOpenAIMessages(stored: StoredMessage[]): OAIMessage[] {
  const result: OAIMessage[] = []

  for (const msg of stored) {
    if (msg.role === 'user') {
      result.push({ role: 'user', content: msg.text_content })
      continue
    }

    const toolBlocks: StoredToolBlock[] = msg.tool_blocks
      ? JSON.parse(msg.tool_blocks)
      : []

    if (toolBlocks.length === 0) {
      result.push({ role: 'assistant', content: msg.text_content })
      continue
    }

    // Assistant with tool calls
    result.push({
      role: 'assistant',
      content: msg.text_content || null,
      tool_calls: toolBlocks.map(tb => ({
        id: tb.id,
        type: 'function' as const,
        function: { name: tb.name, arguments: JSON.stringify(tb.input) },
      })),
    })

    // Tool results
    for (const tb of toolBlocks) {
      result.push({
        role: 'tool',
        tool_call_id: tb.id,
        content: JSON.stringify(tb.result),
      })
    }
  }

  return result
}

export class OpenAIProvider implements AIProvider {
  private client: OpenAI

  constructor() {
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  }

  async *stream(opts: AIProviderOptions & { storedMessages?: StoredMessage[] }): AsyncGenerator<StreamEvent> {
    const messages: OAIMessage[] = [
      { role: 'system', content: opts.systemPrompt },
      ...(opts.storedMessages
        ? buildOpenAIMessages(opts.storedMessages)
        : opts.messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))),
    ]

    const tools = toOpenAITools()

    // Agentic loop
    while (true) {
      const stream = await this.client.chat.completions.create({
        model: 'gpt-4o',
        messages,
        tools,
        stream: true,
      })

      // Accumulate the streamed response
      const toolCallsAccum: Record<number, { id: string; name: string; args: string }> = {}
      let textAccum = ''
      let finishReason: string | null = null

      for await (const chunk of stream) {
        const choice = chunk.choices[0]
        if (!choice) continue

        if (choice.delta.content) {
          textAccum += choice.delta.content
          yield { type: 'text', delta: choice.delta.content }
        }

        for (const tc of choice.delta.tool_calls ?? []) {
          if (!toolCallsAccum[tc.index]) {
            toolCallsAccum[tc.index] = { id: tc.id ?? '', name: tc.function?.name ?? '', args: '' }
          }
          if (tc.id) toolCallsAccum[tc.index].id = tc.id
          if (tc.function?.name) toolCallsAccum[tc.index].name = tc.function.name
          if (tc.function?.arguments) toolCallsAccum[tc.index].args += tc.function.arguments
        }

        if (choice.finish_reason) finishReason = choice.finish_reason
      }

      if (finishReason !== 'tool_calls') {
        yield { type: 'done' }
        break
      }

      // Emit assistant message with tool calls into history
      const toolCallsList = Object.values(toolCallsAccum)
      messages.push({
        role: 'assistant',
        content: textAccum || null,
        tool_calls: toolCallsList.map(tc => ({
          id: tc.id,
          type: 'function' as const,
          function: { name: tc.name, arguments: tc.args },
        })),
      })

      // Execute each tool
      for (const tc of toolCallsList) {
        let input: Record<string, unknown> = {}
        try { input = JSON.parse(tc.args) } catch { /* ignore */ }

        yield { type: 'tool_call', id: tc.id, name: tc.name, input }

        const data = await opts.onToolCall(tc.id, tc.name, input)

        yield { type: 'tool_result', id: tc.id, data }

        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(data),
        })
      }
    }
  }
}
