'use client'

import type { Provider } from '@/lib/types'

const PROVIDERS: { id: Provider; label: string; model: string; color: string }[] = [
  { id: 'anthropic', label: 'Claude', model: 'claude-sonnet-4-5', color: '#d97706' },
  { id: 'openai', label: 'GPT-4o', model: 'gpt-4o', color: '#22c55e' },
]

interface Props {
  value: Provider
  onChange: (p: Provider) => void
}

export default function ProviderSelector({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-bg-input p-1">
      {PROVIDERS.map(p => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          title={p.model}
          className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
            value === p.id
              ? 'bg-bg-card text-ink shadow-sm'
              : 'text-ink-muted hover:text-ink-secondary'
          }`}
        >
          <span
            className="inline-block w-1.5 h-1.5 rounded-full mr-1.5"
            style={{ backgroundColor: p.color }}
          />
          {p.label}
        </button>
      ))}
    </div>
  )
}
