import Database from 'duckdb'
import path from 'path'

// Singleton DuckDB connection — persists across hot reloads in dev
declare global {
  // eslint-disable-next-line no-var
  var __duckdb: { db: Database.Database; conn: Database.Connection } | undefined
}

export function getConnection() {
  if (!globalThis.__duckdb) {
    const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'analytics.duckdb')
    const db = new Database.Database(dbPath)
    const conn = db.connect()
    globalThis.__duckdb = { db, conn }
  }
  return globalThis.__duckdb!
}

// DuckDB returns BigInt for COUNT(*) etc — normalize to Number
function normalizeBigInt(rows: unknown[]): unknown[] {
  return rows.map(row => {
    if (row === null || typeof row !== 'object') return row
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
      out[k] = typeof v === 'bigint' ? Number(v) : v
    }
    return out
  })
}

export function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const { conn } = getConnection()
  return new Promise((resolve, reject) => {
    const cb = (err: Error | null, rows: T[]) => {
      if (err) reject(err)
      else resolve(normalizeBigInt(rows ?? []) as T[])
    }
    if (params.length > 0) {
      conn.all(sql, ...params, cb)
    } else {
      conn.all(sql, cb)
    }
  })
}

export function run(sql: string, params: unknown[] = []): Promise<void> {
  const { conn } = getConnection()
  return new Promise((resolve, reject) => {
    if (params.length > 0) {
      conn.run(sql, ...params, (err: Error | null) => {
        if (err) reject(err)
        else resolve()
      })
    } else {
      conn.run(sql, (err: Error | null) => {
        if (err) reject(err)
        else resolve()
      })
    }
  })
}
