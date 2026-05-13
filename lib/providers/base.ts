import type { ToolResultData } from '@/lib/types'

export type StreamEvent =
  | { type: 'text'; delta: string }
  | { type: 'tool_call'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; id: string; data: ToolResultData }
  | { type: 'done' }

export interface ProviderMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AIProviderOptions {
  messages: ProviderMessage[]
  onToolCall: (id: string, name: string, input: Record<string, unknown>) => Promise<ToolResultData>
  systemPrompt: string
}

export interface AIProvider {
  stream(opts: AIProviderOptions): AsyncGenerator<StreamEvent>
}
