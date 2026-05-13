import { query, run } from './index'

// ── Schema ────────────────────────────────────────────────

const SCHEMA_STMTS = [
  `CREATE TABLE IF NOT EXISTS customers (
    id        VARCHAR PRIMARY KEY,
    name      VARCHAR NOT NULL,
    email     VARCHAR NOT NULL,
    country   VARCHAR NOT NULL,
    segment   VARCHAR NOT NULL,
    joined_at TIMESTAMP NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id         VARCHAR PRIMARY KEY,
    name       VARCHAR NOT NULL,
    category   VARCHAR NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id           VARCHAR PRIMARY KEY,
    customer_id  VARCHAR NOT NULL,
    status       VARCHAR NOT NULL,
    created_at   TIMESTAMP NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    country      VARCHAR NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id           VARCHAR PRIMARY KEY,
    order_id     VARCHAR NOT NULL,
    product_id   VARCHAR NOT NULL,
    product_name VARCHAR NOT NULL,
    category     VARCHAR NOT NULL,
    quantity     INTEGER NOT NULL,
    unit_price   DECIMAL(10,2) NOT NULL,
    total_price  DECIMAL(10,2) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id         VARCHAR PRIMARY KEY,
    title      VARCHAR NOT NULL DEFAULT 'New conversation',
    provider   VARCHAR NOT NULL DEFAULT 'anthropic',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id              VARCHAR PRIMARY KEY,
    conversation_id VARCHAR NOT NULL,
    role            VARCHAR NOT NULL,
    text_content    TEXT NOT NULL DEFAULT '',
    tool_blocks     JSON,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
]

// ── Seed data ─────────────────────────────────────────────

const PRODUCT_CATALOG = [
  { id: 'p001', name: 'MacBook Pro 14"', category: 'Electronics', unit_price: 1999 },
  { id: 'p002', name: 'iPhone 15 Pro', category: 'Electronics', unit_price: 1099 },
  { id: 'p003', name: 'AirPods Pro', category: 'Electronics', unit_price: 249 },
  { id: 'p004', name: 'iPad Air', category: 'Electronics', unit_price: 749 },
  { id: 'p005', name: 'Samsung Galaxy S24', category: 'Electronics', unit_price: 899 },
  { id: 'p006', name: 'Sony WH-1000XM5', category: 'Electronics', unit_price: 349 },
  { id: 'p007', name: 'Dell XPS 15', category: 'Electronics', unit_price: 1799 },
  { id: 'p008', name: 'Apple Watch Series 9', category: 'Electronics', unit_price: 399 },
  { id: 'p009', name: 'Nintendo Switch OLED', category: 'Electronics', unit_price: 349 },
  { id: 'p010', name: 'LG 27" 4K Monitor', category: 'Electronics', unit_price: 599 },
  { id: 'p011', name: 'Nike Air Max 270', category: 'Clothing', unit_price: 150 },
  { id: 'p012', name: "Levi's 501 Jeans", category: 'Clothing', unit_price: 79 },
  { id: 'p013', name: 'Patagonia Nano Puff', category: 'Clothing', unit_price: 229 },
  { id: 'p014', name: 'Adidas Ultraboost', category: 'Clothing', unit_price: 180 },
  { id: 'p015', name: 'Canada Goose Parka', category: 'Clothing', unit_price: 995 },
  { id: 'p016', name: "Arc'teryx Beta Jacket", category: 'Clothing', unit_price: 599 },
  { id: 'p017', name: 'Lululemon Leggings', category: 'Clothing', unit_price: 128 },
  { id: 'p018', name: 'Ralph Lauren Polo', category: 'Clothing', unit_price: 89 },
  { id: 'p019', name: 'Dyson V15 Vacuum', category: 'Home & Garden', unit_price: 699 },
  { id: 'p020', name: 'Instant Pot Duo 7-in-1', category: 'Home & Garden', unit_price: 99 },
  { id: 'p021', name: 'Breville Espresso Machine', category: 'Home & Garden', unit_price: 499 },
  { id: 'p022', name: 'Dyson Pure Cool Fan', category: 'Home & Garden', unit_price: 449 },
  { id: 'p023', name: 'KitchenAid Stand Mixer', category: 'Home & Garden', unit_price: 379 },
  { id: 'p024', name: 'Ninja Air Fryer XL', category: 'Home & Garden', unit_price: 149 },
  { id: 'p025', name: 'Weber Spirit Grill', category: 'Home & Garden', unit_price: 499 },
  { id: 'p026', name: 'Philips Hue Starter Kit', category: 'Home & Garden', unit_price: 179 },
  { id: 'p027', name: 'Peloton Bike+', category: 'Sports', unit_price: 2495 },
  { id: 'p028', name: 'Wilson Pro Staff Racket', category: 'Sports', unit_price: 229 },
  { id: 'p029', name: 'Manduka PRO Yoga Mat', category: 'Sports', unit_price: 120 },
  { id: 'p030', name: 'Garmin Forerunner 265', category: 'Sports', unit_price: 449 },
  { id: 'p031', name: 'TRX Suspension Trainer', category: 'Sports', unit_price: 199 },
  { id: 'p032', name: 'Hydro Flask 32oz', category: 'Sports', unit_price: 45 },
  { id: 'p033', name: 'La Mer Moisturizing Cream', category: 'Beauty', unit_price: 345 },
  { id: 'p034', name: 'Dyson Airwrap', category: 'Beauty', unit_price: 599 },
  { id: 'p035', name: 'Tatcha Dewy Skin Cream', category: 'Beauty', unit_price: 89 },
  { id: 'p036', name: 'NARS Sheer Glow Foundation', category: 'Beauty', unit_price: 49 },
  { id: 'p037', name: 'Charlotte Tilbury Magic Cream', category: 'Beauty', unit_price: 105 },
]

const FIRST_NAMES = ['James','Emma','Oliver','Sophia','Noah','Isabella','Liam','Mia','William','Charlotte','Ethan','Amelia','Mason','Harper','Lucas','Evelyn','Logan','Abigail','Benjamin','Emily','Aiden','Elizabeth','Elijah','Sofia','Jackson','Avery','Sebastian','Ella','Mateo','Scarlett','Jack','Grace','Owen','Chloe','Samuel','Victoria','Henry','Riley','David','Aria']
const LAST_NAMES = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez','Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin','Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Ramirez','Lewis','Robinson','Walker','Young','Allen','King','Wright','Scott']
const COUNTRIES = ['United States','United States','United States','United States','United Kingdom','United Kingdom','Germany','France','Canada','Canada']
const SEGMENTS = ['consumer','consumer','consumer','smb','smb','mid-market','enterprise']
const STATUSES = ['completed','completed','completed','completed','completed','completed','completed','completed','refunded','cancelled']

function lcg(seed: number) {
  let s = seed >>> 0
  return () => {
    s = ((s * 1664525) + 1013904223) >>> 0
    return s / 0x100000000
  }
}

function weightedDate(rng: () => number, year: number): Date {
  const weights = [1,1,1.1,1.1,1.2,1.2,1.2,1.3,1.4,1.8,2.4,2.6]
  const total = weights.reduce((a, b) => a + b, 0)
  let roll = rng() * total
  let month = 0
  for (let i = 0; i < 12; i++) {
    roll -= weights[i]
    if (roll <= 0) { month = i; break }
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.floor(rng() * daysInMonth) + 1, Math.floor(rng() * 24), Math.floor(rng() * 60))
}

function fmtDate(d: Date) {
  return d.toISOString().replace('T', ' ').substring(0, 19)
}

async function seedData() {
  const rng = lcg(42)

  // customers
  const custRows: string[] = []
  for (let i = 0; i < 500; i++) {
    const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]
    const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]
    const country = COUNTRIES[Math.floor(rng() * COUNTRIES.length)]
    const segment = SEGMENTS[Math.floor(rng() * SEGMENTS.length)]
    const joined = weightedDate(rng, 2022)
    const id = `cust_${String(i).padStart(4,'0')}`
    const email = `${first.toLowerCase()}${i}@example.com`
    custRows.push(`('${id}','${first} ${last}','${email}','${country}','${segment}','${fmtDate(joined)}')`)
  }
  for (let i = 0; i < custRows.length; i += 100) {
    await run(`INSERT INTO customers VALUES ${custRows.slice(i, i+100).join(',')}`)
  }

  // products
  for (const p of PRODUCT_CATALOG) {
    await run(`INSERT INTO products VALUES (?,?,?,?)`, [p.id, p.name, p.category, p.unit_price])
  }

  // orders + items
  const orderRows: string[] = []
  const itemRows: string[] = []
  let itemIdx = 0

  for (let yr = 2023; yr <= 2024; yr++) {
    const count = yr === 2023 ? 3500 : 4500
    for (let i = 0; i < count; i++) {
      const orderId = `ord_${yr}_${String(i).padStart(5,'0')}`
      const custId = `cust_${String(Math.floor(rng() * 500)).padStart(4,'0')}`
      const country = COUNTRIES[Math.floor(rng() * COUNTRIES.length)]
      const status = STATUSES[Math.floor(rng() * STATUSES.length)]
      const createdAt = weightedDate(rng, yr)
      const itemCount = Math.floor(rng() * 4) + 1
      let total = 0

      for (let j = 0; j < itemCount; j++) {
        const prod = PRODUCT_CATALOG[Math.floor(rng() * PRODUCT_CATALOG.length)]
        const qty = Math.floor(rng() * 3) + 1
        const lineTotal = prod.unit_price * qty
        total += lineTotal
        const itemId = `item_${String(itemIdx++).padStart(7,'0')}`
        itemRows.push(`('${itemId}','${orderId}','${prod.id}','${prod.name.replace(/'/g,"''")}','${prod.category}',${qty},${prod.unit_price},${lineTotal})`)
      }
      orderRows.push(`('${orderId}','${custId}','${status}','${fmtDate(createdAt)}',${total.toFixed(2)},'${country}')`)
    }
  }

  for (let i = 0; i < orderRows.length; i += 500) {
    await run(`INSERT INTO orders VALUES ${orderRows.slice(i, i+500).join(',')}`)
  }
  for (let i = 0; i < itemRows.length; i += 500) {
    await run(`INSERT INTO order_items VALUES ${itemRows.slice(i, i+500).join(',')}`)
  }
}

// ── Public API ────────────────────────────────────────────

let initialized = false

export async function ensureInitialized() {
  if (initialized) return
  initialized = true

  for (const stmt of SCHEMA_STMTS) {
    await run(stmt)
  }

  const rows = await query<{ cnt: number }>('SELECT COUNT(*) as cnt FROM orders')
  if ((rows[0]?.cnt ?? 0) === 0) {
    console.log('[db] Seeding analytics dataset…')
    await seedData()
    console.log('[db] Seed complete.')
  }
}
