export type Provider = 'anthropic' | 'openai'

// ── Chat UI types ─────────────────────────────────────────

export interface Conversation {
  id: string
  title: string
  provider: Provider
  createdAt: string
  updatedAt: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  blocks: MessageBlock[]
  createdAt: string
  isStreaming?: boolean
}

export type MessageBlock =
  | { type: 'text'; content: string }
  | { type: 'tool_pending'; toolName: string; toolCallId: string }
  | { type: 'tool_result'; toolName: string; toolCallId: string; data: ToolResultData }

// ── Tool result data shapes ───────────────────────────────

export type ToolResultData = KPICardData | ChartData | SuggestionsData | ErrorData

export interface KPICardData {
  kind: 'kpi'
  title: string
  value: number | string | null
  comparison?: number | string | null
  prefix?: string
  suffix?: string
  description?: string
}

export interface ChartData {
  kind: 'chart'
  title: string
  chartType: 'line' | 'bar' | 'pie' | 'table'
  data: Record<string, unknown>[]
  xKey: string
  yKeys: string[]
  description?: string
}

export interface SuggestionsData {
  kind: 'suggestions'
  suggestions: { label: string; prompt: string }[]
}

export interface ErrorData {
  kind: 'error'
  message: string
}

// ── SSE event types ───────────────────────────────────────

export type SSEEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'tool_call'; toolCallId: string; toolName: string }
  | { type: 'tool_result'; toolCallId: string; toolName: string; data: ToolResultData }
  | { type: 'done' }
  | { type: 'error'; message: string }

// ── DB stored types ───────────────────────────────────────

export interface StoredMessage {
  id: string
  conversation_id: string
  role: 'user' | 'assistant'
  text_content: string
  tool_blocks: string | null  // JSON string
  created_at: string
}

export interface StoredToolBlock {
  id: string
  name: string
  input: Record<string, unknown>
  result: ToolResultData
}
