'use client'

import type { SuggestionsData } from '@/lib/types'

interface Props {
  data: SuggestionsData
  onSelect: (prompt: string) => void
}

export default function SuggestionChips({ data, onSelect }: Props) {
  return (
    <div className="flex flex-wrap gap-2 mt-1 animate-fade-in">
      {data.suggestions.map((s, i) => (
        <button
          key={i}
          onClick={() => onSelect(s.prompt)}
          className="suggestion-chip"
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}
