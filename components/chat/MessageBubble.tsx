'use client'

import type { ChatMessage, MessageBlock, ToolResultData } from '@/lib/types'
import KPICard from '@/components/tools/KPICard'
import ChartRenderer from '@/components/tools/ChartRenderer'
import SuggestionChips from '@/components/tools/SuggestionChips'
import ErrorBlock from '@/components/tools/ErrorBlock'
import { Loader2 } from 'lucide-react'

interface Props {
  message: ChatMessage
  onSuggestion: (prompt: string) => void
}

function ToolBlock({ block, onSuggestion }: { block: MessageBlock; onSuggestion: (s: string) => void }) {
  if (block.type === 'tool_pending') {
    return (
      <div className="flex items-center gap-2 text-xs text-ink-muted py-1 animate-fade-in">
        <Loader2 size={12} className="animate-spin" />
        <span>Running <span className="text-accent font-mono">{block.toolName}</span>…</span>
      </div>
    )
  }

  if (block.type === 'tool_result') {
    const data = block.data as ToolResultData
    switch (data.kind) {
      case 'kpi':
        return <KPICard data={data} />
      case 'chart':
        return <ChartRenderer data={data} />
      case 'suggestions':
        return <SuggestionChips data={data} onSelect={onSuggestion} />
      case 'error':
        return <ErrorBlock data={data} />
    }
  }

  return null
}

export default function MessageBubble({ message, onSuggestion }: Props) {
  const isUser = message.role === 'user'

  if (isUser) {
    const text = message.blocks.find(b => b.type === 'text')
    return (
      <div className="flex justify-end mb-4 animate-slide-up">
        <div className="user-bubble">
          {(text as any)?.content ?? ''}
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3 mb-6 animate-slide-up">
      {/* Avatar */}
      <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-accent text-xs font-bold">A</span>
      </div>

      <div className="flex-1 min-w-0 space-y-3">
        {message.blocks.map((block, i) => {
          if (block.type === 'text') {
            if (!block.content && !message.isStreaming) return null
            return (
              <div key={i} className="assistant-text">
                {block.content}
                {message.isStreaming && block === message.blocks[message.blocks.length - 1] && (
                  <span className="inline-block w-0.5 h-4 bg-accent ml-0.5 animate-pulse-slow align-text-bottom" />
                )}
              </div>
            )
          }
          return <ToolBlock key={i} block={block} onSuggestion={onSuggestion} />
        })}

        {message.isStreaming && message.blocks.length === 0 && (
          <div className="flex gap-1 items-center py-1">
            {[0, 1, 2].map(i => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-ink-muted animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
