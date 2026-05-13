import { NextRequest, NextResponse } from 'next/server'
import { ensureInitialized } from '@/lib/db/seed'
import { query, run } from '@/lib/db/index'
import type { StoredMessage } from '@/lib/types'

export const runtime = 'nodejs'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  await ensureInitialized()

  const conv = await query<{ id: string; title: string; provider: string; created_at: string; updated_at: string }>(
    `SELECT id, title, provider, created_at, updated_at FROM conversations WHERE id = ?`,
    [params.id],
  )
  if (!conv[0]) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const messages = await query<StoredMessage>(
    `SELECT id, conversation_id, role, text_content, tool_blocks, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC`,
    [params.id],
  )

  return NextResponse.json({ conversation: conv[0], messages })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  await ensureInitialized()
  const body = await req.json() as { provider?: string; title?: string }
  if (body.provider) {
    await run(`UPDATE conversations SET provider=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`, [body.provider, params.id])
  }
  if (body.title) {
    await run(`UPDATE conversations SET title=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`, [body.title, params.id])
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  await ensureInitialized()
  await run(`DELETE FROM messages WHERE conversation_id = ?`, [params.id])
  await run(`DELETE FROM conversations WHERE id = ?`, [params.id])
  return NextResponse.json({ ok: true })
}
