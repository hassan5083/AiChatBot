import { NextResponse } from 'next/server'
import { ensureInitialized } from '@/lib/db/seed'
import { query } from '@/lib/db/index'

export const runtime = 'nodejs'

export async function GET() {
  await ensureInitialized()
  const counts = await query<{ tbl: string; cnt: number }>(`
    SELECT 'orders' as tbl, COUNT(*) as cnt FROM orders
    UNION ALL SELECT 'customers', COUNT(*) FROM customers
    UNION ALL SELECT 'products', COUNT(*) FROM products
    UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
  `)
  const sample = await query(`
    SELECT status, YEAR(created_at) as yr, COUNT(*) as cnt, ROUND(SUM(total_amount),2) as rev
    FROM orders GROUP BY 1,2 ORDER BY 2,1
  `)
  return NextResponse.json({ counts, sample })
}
