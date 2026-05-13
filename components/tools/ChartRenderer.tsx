'use client'

import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import type { ChartData } from '@/lib/types'

const COLORS = ['#818cf8', '#34d399', '#fbbf24', '#f87171', '#60a5fa', '#c084fc', '#fb923c', '#2dd4bf']

const fmt = (v: unknown) => {
  const n = Number(v)
  if (isNaN(n)) return String(v)
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(0)}K`
  return n.toLocaleString()
}

const tickFmt = (v: unknown) => {
  const n = Number(v)
  if (isNaN(n)) return String(v).slice(0, 10)
  return fmt(n)
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-card border border-border rounded-lg px-3 py-2 shadow-xl text-xs">
      {label && <p className="text-ink-secondary mb-1 font-medium">{label}</p>}
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-mono">
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  )
}

interface Props {
  data: ChartData
}

export default function ChartRenderer({ data }: Props) {
  const { title, chartType, data: rows, xKey, yKeys, description } = data

  if (!rows || rows.length === 0) {
    return (
      <div className="chart-card">
        <p className="text-ink text-sm font-semibold mb-1">{title}</p>
        <p className="text-ink-muted text-xs">No data</p>
      </div>
    )
  }

  if (chartType === 'table') {
    const cols = Object.keys(rows[0])
    return (
      <div className="chart-card animate-slide-up overflow-hidden">
        <p className="text-ink text-sm font-semibold mb-1">{title}</p>
        {description && <p className="text-ink-muted text-xs mb-3">{description}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                {cols.map(c => (
                  <th key={c} className="text-left py-2 px-2 text-ink-muted font-medium uppercase tracking-wider">
                    {c.replace(/_/g, ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-bg-card' : 'bg-transparent'}>
                  {cols.map(c => (
                    <td key={c} className="py-2 px-2 text-ink font-mono">
                      {typeof row[c] === 'number' ? fmt(row[c]) : String(row[c] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  if (chartType === 'pie') {
    const key = yKeys[0] ?? Object.keys(rows[0]).find(k => k !== xKey) ?? ''
    return (
      <div className="chart-card animate-slide-up">
        <p className="text-ink text-sm font-semibold mb-1">{title}</p>
        {description && <p className="text-ink-muted text-xs mb-3">{description}</p>}
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={rows}
              dataKey={key}
              nameKey={xKey}
              cx="50%"
              cy="50%"
              outerRadius={100}
              innerRadius={55}
              paddingAngle={2}
            >
              {rows.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              iconType="circle"
              iconSize={8}
              formatter={(v) => <span className="text-ink-secondary text-xs">{v}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    )
  }

  if (chartType === 'bar') {
    return (
      <div className="chart-card animate-slide-up">
        <p className="text-ink text-sm font-semibold mb-1">{title}</p>
        {description && <p className="text-ink-muted text-xs mb-3">{description}</p>}
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={rows} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#292d3e" />
            <XAxis dataKey={xKey} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={tickFmt} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={tickFmt} width={55} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(129,140,248,0.06)' }} />
            {yKeys.length > 1 && <Legend formatter={(v) => <span className="text-ink-secondary text-xs">{v}</span>} />}
            {yKeys.map((key, i) => (
              <Bar key={key} dataKey={key} fill={COLORS[i % COLORS.length]} radius={[3, 3, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  }

  // line (default)
  return (
    <div className="chart-card animate-slide-up">
      <p className="text-ink text-sm font-semibold mb-1">{title}</p>
      {description && <p className="text-ink-muted text-xs mb-3">{description}</p>}
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={rows} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#292d3e" />
          <XAxis dataKey={xKey} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={tickFmt} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={tickFmt} width={55} />
          <Tooltip content={<CustomTooltip />} />
          {yKeys.length > 1 && <Legend formatter={(v) => <span className="text-ink-secondary text-xs">{v}</span>} />}
          {yKeys.map((key, i) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
