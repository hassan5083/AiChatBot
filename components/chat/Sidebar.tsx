'use client'

import { useState } from 'react'
import { MessageSquare, Plus, Trash2, BarChart2 } from 'lucide-react'
import type { Conversation, Provider } from '@/lib/types'

interface Props {
  conversations: Conversation[]
  activeId: string | null
  provider: Provider
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
}

function relativeTime(iso: string) {
  const ms = Date.now() - new Date(iso).getTime()
  if (ms < 60_000) return 'just now'
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ago`
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h ago`
  return `${Math.floor(ms / 86_400_000)}d ago`
}

export default function Sidebar({ conversations, activeId, provider, onSelect, onCreate, onDelete }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <aside className="sidebar">
      {/* Header */}
      <div className="px-4 py-4 border-b border-border">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-accent/20 flex items-center justify-center">
            <BarChart2 size={15} className="text-accent" />
          </div>
          <span className="font-semibold text-ink text-sm tracking-tight">Analytics Chat</span>
        </div>
        <button onClick={onCreate} className="new-chat-btn w-full">
          <Plus size={14} />
          New conversation
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2">
        {conversations.length === 0 && (
          <p className="text-ink-muted text-xs text-center mt-8 px-4">
            Start a conversation to explore your data
          </p>
        )}
        {conversations.map(conv => (
          <div
            key={conv.id}
            onMouseEnter={() => setHovered(conv.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onSelect(conv.id)}
            className={`conv-item group ${conv.id === activeId ? 'conv-item-active' : ''}`}
          >
            <MessageSquare size={13} className="shrink-0 mt-0.5 text-ink-muted" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-ink truncate">{conv.title}</p>
              <p className="text-[10px] text-ink-muted mt-0.5 flex items-center gap-1.5">
                <span
                  className={`inline-block w-1.5 h-1.5 rounded-full ${conv.provider === 'anthropic' ? 'bg-amber-500' : 'bg-green-500'}`}
                />
                {conv.provider === 'anthropic' ? 'Claude' : 'GPT-4o'} · {relativeTime(conv.updated_at)}
              </p>
            </div>
            {hovered === conv.id && (
              <button
                onClick={e => { e.stopPropagation(); onDelete(conv.id) }}
                className="p-1 rounded hover:bg-down/20 text-ink-muted hover:text-down transition-colors"
              >
                <Trash2 size={11} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Footer hint */}
      <div className="px-4 py-3 border-t border-border">
        <p className="text-[10px] text-ink-muted">
          E-commerce dataset · 8K orders · 2023–2024
        </p>
      </div>
    </aside>
  )
}
