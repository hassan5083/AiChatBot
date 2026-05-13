import Anthropic from '@anthropic-ai/sdk'
import { toAnthropicTools } from '@/lib/tools/definitions'
import type { AIProvider, AIProviderOptions, StreamEvent } from './base'
import type { StoredMessage, StoredToolBlock } from '@/lib/types'

type AnthropicMessage = Anthropic.MessageParam

function buildAnthropicMessages(stored: StoredMessage[]): AnthropicMessage[] {
  const result: AnthropicMessage[] = []

  for (const msg of stored) {
    if (msg.role === 'user') {
      result.push({ role: 'user', content: msg.text_content })
      continue
    }

    // Assistant message — may include tool calls
    const toolBlocks: StoredToolBlock[] = msg.tool_blocks
      ? JSON.parse(msg.tool_blocks)
      : []

    if (toolBlocks.length === 0) {
      result.push({ role: 'assistant', content: msg.text_content })
      continue
    }

    // Build assistant content block with text + tool_use entries
    const assistantContent: Anthropic.ContentBlock[] = []
    if (msg.text_content) {
      assistantContent.push({ type: 'text', text: msg.text_content })
    }
    for (const tb of toolBlocks) {
      assistantContent.push({
        type: 'tool_use',
        id: tb.id,
        name: tb.name,
        input: tb.input,
      } as Anthropic.ToolUseBlock)
    }
    result.push({ role: 'assistant', content: assistantContent })

    // Tool results go in the following user message
    result.push({
      role: 'user',
      content: toolBlocks.map(tb => ({
        type: 'tool_result' as const,
        tool_use_id: tb.id,
        content: JSON.stringify(tb.result),
      })),
    })
  }

  return result
}

export class AnthropicProvider implements AIProvider {
  private client: Anthropic

  constructor() {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  }

  async *stream(opts: AIProviderOptions & { storedMessages?: StoredMessage[] }): AsyncGenerator<StreamEvent> {
    const messages = opts.storedMessages
      ? buildAnthropicMessages(opts.storedMessages)
      : opts.messages.map(m => ({ role: m.role, content: m.content }))

    const tools = toAnthropicTools()

    // Agentic loop — keep calling until stop_reason !== 'tool_use'
    while (true) {
      const stream = this.client.messages.stream({
        model: 'claude-sonnet-4-5',
        max_tokens: 4096,
        system: opts.systemPrompt,
        messages,
        tools,
      })

      // Stream text deltas
      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          yield { type: 'text', delta: event.delta.text }
        }
      }

      const finalMsg = await stream.finalMessage()

      if (finalMsg.stop_reason !== 'tool_use') {
        yield { type: 'done' }
        break
      }

      // Handle tool calls
      const assistantContent = finalMsg.content
      messages.push({ role: 'assistant', content: assistantContent })

      const toolResults: Anthropic.ToolResultBlockParam[] = []

      for (const block of assistantContent) {
        if (block.type !== 'tool_use') continue

        yield { type: 'tool_call', id: block.id, name: block.name, input: block.input as Record<string, unknown> }

        const data = await opts.onToolCall(block.id, block.name, block.input as Record<string, unknown>)

        yield { type: 'tool_result', id: block.id, data }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(data),
        })
      }

      messages.push({ role: 'user', content: toolResults })
    }
  }
}
