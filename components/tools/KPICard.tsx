'use client'

import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import type { KPICardData } from '@/lib/types'

function formatValue(v: number | string | null, prefix?: string, suffix?: string): string {
  if (v === null) return '—'
  if (typeof v === 'string') return `${prefix ?? ''}${v}${suffix ?? ''}`
  const n = Number(v)
  if (isNaN(n)) return String(v)
  const formatted =
    Math.abs(n) >= 1_000_000
      ? `${(n / 1_000_000).toFixed(2)}M`
      : Math.abs(n) >= 1_000
      ? `${(n / 1_000).toFixed(1)}K`
      : n % 1 === 0
      ? n.toLocaleString()
      : n.toFixed(2)
  return `${prefix ?? ''}${formatted}${suffix ?? ''}`
}

interface Props {
  data: KPICardData
}

export default function KPICard({ data }: Props) {
  const { title, value, comparison, prefix, suffix, description } = data

  let pct: number | null = null
  let direction: 'up' | 'down' | 'flat' = 'flat'

  if (value !== null && comparison !== null && comparison !== undefined) {
    const cur = Number(value)
    const prev = Number(comparison)
    if (!isNaN(cur) && !isNaN(prev) && prev !== 0) {
      pct = ((cur - prev) / Math.abs(prev)) * 100
      direction = pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat'
    }
  }

  return (
    <div className="kpi-card animate-slide-up">
      <p className="text-ink-muted text-xs font-medium uppercase tracking-widest mb-2">{title}</p>
      <p className="text-4xl font-bold text-ink tabular-nums">
        {formatValue(value, prefix, suffix)}
      </p>

      {pct !== null && (
        <div className={`flex items-center gap-1.5 mt-3 text-sm font-medium ${direction === 'up' ? 'text-up' : direction === 'down' ? 'text-down' : 'text-ink-muted'}`}>
          {direction === 'up' ? <TrendingUp size={14} /> : direction === 'down' ? <TrendingDown size={14} /> : <Minus size={14} />}
          <span>{pct > 0 ? '+' : ''}{pct.toFixed(1)}% vs prior period</span>
        </div>
      )}

      {description && (
        <p className="text-ink-muted text-xs mt-2">{description}</p>
      )}
    </div>
  )
}
