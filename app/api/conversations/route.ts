import { NextRequest, NextResponse } from 'next/server'
import { v4 as uuid } from 'uuid'
import { ensureInitialized } from '@/lib/db/seed'
import { query, run } from '@/lib/db/index'
import type { Provider } from '@/lib/types'

export const runtime = 'nodejs'

export async function GET() {
  await ensureInitialized()
  const rows = await query<{
    id: string
    title: string
    provider: string
    created_at: string
    updated_at: string
  }>(`SELECT id, title, provider, created_at, updated_at FROM conversations ORDER BY updated_at DESC LIMIT 50`)
  return NextResponse.json(rows)
}

export async function POST(req: NextRequest) {
  await ensureInitialized()
  const { provider } = (await req.json()) as { provider: Provider }
  const id = uuid()
  await run(
    `INSERT INTO conversations (id, title, provider, created_at, updated_at) VALUES (?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
    [id, 'New conversation', provider ?? 'anthropic'],
  )
  return NextResponse.json({ id, title: 'New conversation', provider, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
}
