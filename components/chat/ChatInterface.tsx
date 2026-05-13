'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { v4 as uuid } from 'uuid'
import Sidebar from './Sidebar'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import ProviderSelector from './ProviderSelector'
import type { ChatMessage, Conversation, Provider, SSEEvent, StoredMessage, StoredToolBlock } from '@/lib/types'
import { BarChart2, Sparkles } from 'lucide-react'

// Reconstruct ChatMessage[] from stored messages
function hydrate(stored: StoredMessage[]): ChatMessage[] {
  return stored.map(m => {
    const toolBlocks: StoredToolBlock[] = m.tool_blocks ? JSON.parse(m.tool_blocks) : []
    const blocks: ChatMessage['blocks'] = []

    if (m.text_content) blocks.push({ type: 'text', content: m.text_content })
    for (const tb of toolBlocks) {
      blocks.push({ type: 'tool_result', toolCallId: tb.id, toolName: tb.name, data: tb.result })
    }

    return {
      id: m.id,
      role: m.role as 'user' | 'assistant',
      blocks,
      createdAt: m.created_at,
    }
  })
}

const WELCOME_PROMPTS = [
  'What was the total revenue in 2024?',
  'Show me monthly revenue trend for both years',
  'Which product category performs best?',
  'How does revenue break down by country?',
  'Compare Q4 2023 vs Q4 2024',
  'What are the top 10 products by revenue?',
]

export default function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [provider, setProvider] = useState<Provider>('anthropic')
  const [streaming, setStreaming] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Load conversations on mount
  useEffect(() => {
    fetch('/api/conversations')
      .then(r => r.json())
      .then(data => setConversations(data))
      .catch(console.error)
  }, [])

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadConversation = useCallback(async (id: string) => {
    const res = await fetch(`/api/conversations/${id}`)
    const data = await res.json()
    setActiveId(id)
    setProvider(data.conversation.provider as Provider)
    setMessages(hydrate(data.messages))
  }, [])

  const createConversation = useCallback(async (prov?: Provider) => {
    const p = prov ?? provider
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: p }),
    })
    const conv = await res.json()
    setConversations(prev => [conv, ...prev])
    setActiveId(conv.id)
    setMessages([])
    setProvider(p)
    return conv.id
  }, [provider])

  const deleteConversation = useCallback(async (id: string) => {
    await fetch(`/api/conversations/${id}`, { method: 'DELETE' })
    setConversations(prev => prev.filter(c => c.id !== id))
    if (activeId === id) {
      setActiveId(null)
      setMessages([])
    }
  }, [activeId])

  const handleProviderChange = useCallback(async (p: Provider) => {
    setProvider(p)
    if (activeId) {
      await fetch(`/api/conversations/${activeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: p }),
      })
      setConversations(prev => prev.map(c => c.id === activeId ? { ...c, provider: p } : c))
    }
  }, [activeId])

  const sendMessage = useCallback(async (text: string) => {
    if (streaming) return

    let convId = activeId
    if (!convId) convId = await createConversation()

    // Optimistic user message
    const userMsgId = uuid()
    setMessages(prev => [...prev, {
      id: userMsgId,
      role: 'user',
      blocks: [{ type: 'text', content: text }],
      createdAt: new Date().toISOString(),
    }])

    // Streaming assistant message
    const assistantMsgId = uuid()
    setMessages(prev => [...prev, {
      id: assistantMsgId,
      role: 'assistant',
      blocks: [],
      createdAt: new Date().toISOString(),
      isStreaming: true,
    }])

    setStreaming(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: convId, message: text, provider }),
      })

      if (!res.body) throw new Error('No response body')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      const updateMsg = (updater: (m: ChatMessage) => ChatMessage) => {
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? updater(m) : m))
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6)) as SSEEvent

            switch (event.type) {
              case 'text_delta':
                updateMsg(m => {
                  const blocks = [...m.blocks]
                  const last = blocks[blocks.length - 1]
                  if (last?.type === 'text') {
                    return { ...m, blocks: [...blocks.slice(0, -1), { type: 'text', content: last.content + event.delta }] }
                  }
                  return { ...m, blocks: [...blocks, { type: 'text', content: event.delta }] }
                })
                break

              case 'tool_call':
                updateMsg(m => ({
                  ...m,
                  blocks: [...m.blocks, { type: 'tool_pending', toolCallId: event.toolCallId, toolName: event.toolName }],
                }))
                break

              case 'tool_result':
                updateMsg(m => ({
                  ...m,
                  blocks: m.blocks.map(b =>
                    b.type === 'tool_pending' && b.toolCallId === event.toolCallId
                      ? { type: 'tool_result', toolCallId: event.toolCallId, toolName: event.toolName, data: event.data }
                      : b
                  ),
                }))
                break

              case 'done':
                updateMsg(m => ({ ...m, isStreaming: false }))
                // Refresh conversation list to update title + timestamp
                fetch('/api/conversations').then(r => r.json()).then(setConversations)
                break

              case 'error':
                updateMsg(m => ({
                  ...m,
                  isStreaming: false,
                  blocks: [...m.blocks, { type: 'tool_result', toolCallId: 'err', toolName: 'error', data: { kind: 'error', message: event.message } }],
                }))
                break
            }
          } catch { /* malformed line */ }
        }
      }
    } finally {
      setStreaming(false)
      setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, isStreaming: false } : m))
    }
  }, [activeId, provider, streaming, createConversation])

  const isEmpty = messages.length === 0

  return (
    <div className="flex h-screen bg-bg-base overflow-hidden">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        provider={provider}
        onSelect={loadConversation}
        onCreate={() => createConversation()}
        onDelete={deleteConversation}
      />

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-accent" />
            <span className="text-ink text-sm font-medium">
              {conversations.find(c => c.id === activeId)?.title ?? 'Analytics Assistant'}
            </span>
          </div>
          <ProviderSelector value={provider} onChange={handleProviderChange} />
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-accent/15 border border-accent/25 flex items-center justify-center mb-5">
                <BarChart2 size={28} className="text-accent" />
              </div>
              <h2 className="text-xl font-semibold text-ink mb-2">Ask anything about your data</h2>
              <p className="text-ink-secondary text-sm mb-8 leading-relaxed">
                Explore your e-commerce dataset with natural language. Get interactive charts, KPI cards, and insights — powered by Claude or GPT-4o.
              </p>
              <div className="grid grid-cols-2 gap-2 w-full">
                {WELCOME_PROMPTS.map(p => (
                  <button
                    key={p}
                    onClick={() => sendMessage(p)}
                    className="suggestion-chip text-left"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              {messages.map(m => (
                <MessageBubble key={m.id} message={m} onSuggestion={sendMessage} />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="px-6 pb-6 shrink-0">
          <div className="max-w-3xl mx-auto">
            <MessageInput
              onSend={sendMessage}
              disabled={streaming}
              placeholder={streaming ? 'Thinking…' : 'Ask about revenue, trends, customers…'}
            />
            <p className="text-ink-muted text-[10px] text-center mt-2">
              Shift+Enter for new line · responses may take a moment
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
