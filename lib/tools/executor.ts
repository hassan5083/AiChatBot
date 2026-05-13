import { query } from '@/lib/db/index'
import type { ToolResultData } from '@/lib/types'

function formatNumber(v: unknown): string | number | null {
  if (v === null || v === undefined) return null
  const n = Number(v)
  if (isNaN(n)) return String(v)
  return n
}

export async function executeTool(
  name: string,
  input: Record<string, unknown>,
): Promise<ToolResultData> {
  try {
    switch (name) {
      case 'render_kpi_card': {
        const sql = input.sql as string
        const rows = await query(sql)
        const firstRow = rows[0]
        const value = firstRow ? formatNumber(Object.values(firstRow)[0]) : null

        let comparison: number | string | null = null
        if (input.comparison_sql) {
          const compRows = await query(input.comparison_sql as string)
          const compRow = compRows[0]
          comparison = compRow ? formatNumber(Object.values(compRow)[0]) : null
        }

        return {
          kind: 'kpi',
          title: input.title as string,
          value,
          comparison,
          prefix: input.prefix as string | undefined,
          suffix: input.suffix as string | undefined,
          description: input.description as string | undefined,
        }
      }

      case 'render_chart': {
        const sql = input.sql as string
        const rows = await query(sql)

        // Normalize numeric values in rows
        const data = rows.map(row => {
          const out: Record<string, unknown> = {}
          for (const [k, v] of Object.entries(row)) {
            const n = Number(v)
            out[k] = !isNaN(n) && v !== null && v !== '' ? n : v
          }
          return out
        })

        const yKeys = (input.y_keys as string[]) ?? []

        return {
          kind: 'chart',
          title: input.title as string,
          chartType: input.chart_type as 'line' | 'bar' | 'pie' | 'table',
          data,
          xKey: input.x_key as string,
          yKeys,
          description: input.description as string | undefined,
        }
      }

      case 'render_suggestions': {
        const raw = input.suggestions as (string | { label: string; prompt: string })[]
        const suggestions = raw.map(s =>
          typeof s === 'string' ? { label: s, prompt: s } : s,
        )
        return { kind: 'suggestions', suggestions }
      }

      default:
        return { kind: 'error', message: `Unknown tool: ${name}` }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return { kind: 'error', message: `Tool execution failed: ${msg}` }
  }
}
