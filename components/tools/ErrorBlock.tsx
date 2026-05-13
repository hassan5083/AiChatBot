'use client'

import { AlertCircle } from 'lucide-react'
import type { ErrorData } from '@/lib/types'

export default function ErrorBlock({ data }: { data: ErrorData }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-down/30 bg-down/5 px-3 py-2.5 text-xs text-down animate-fade-in">
      <AlertCircle size={13} className="shrink-0 mt-0.5" />
      <span>{data.message}</span>
    </div>
  )
}
