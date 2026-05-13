import { NextResponse } from 'next/server'
import { query, run } from '@/lib/db/index'

export const runtime = 'nodejs'

const SCHEMA_STMTS = [
  `CREATE TABLE IF NOT EXISTS customers (id VARCHAR PRIMARY KEY, name VARCHAR NOT NULL, email VARCHAR NOT NULL, country VARCHAR NOT NULL, segment VARCHAR NOT NULL, joined_at TIMESTAMP NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS products (id VARCHAR PRIMARY KEY, name VARCHAR NOT NULL, category VARCHAR NOT NULL, unit_price DECIMAL(10,2) NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (id VARCHAR PRIMARY KEY, customer_id VARCHAR NOT NULL, status VARCHAR NOT NULL, created_at TIMESTAMP NOT NULL, total_amount DECIMAL(10,2) NOT NULL, country VARCHAR NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS order_items (id VARCHAR PRIMARY KEY, order_id VARCHAR NOT NULL, product_id VARCHAR NOT NULL, product_name VARCHAR NOT NULL, category VARCHAR NOT NULL, quantity INTEGER NOT NULL, unit_price DECIMAL(10,2) NOT NULL, total_price DECIMAL(10,2) NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS conversations (id VARCHAR PRIMARY KEY, title VARCHAR NOT NULL DEFAULT 'New conversation', provider VARCHAR NOT NULL DEFAULT 'anthropic', created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS messages (id VARCHAR PRIMARY KEY, conversation_id VARCHAR NOT NULL, role VARCHAR NOT NULL, text_content TEXT NOT NULL DEFAULT '', tool_blocks JSON, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
]

const PRODUCTS = [
  ['p001','MacBook Pro 14"','Electronics',1999],['p002','iPhone 15 Pro','Electronics',1099],
  ['p003','AirPods Pro','Electronics',249],['p004','iPad Air','Electronics',749],
  ['p005','Samsung Galaxy S24','Electronics',899],['p006','Sony WH-1000XM5','Electronics',349],
  ['p007','Dell XPS 15','Electronics',1799],['p008','Apple Watch Series 9','Electronics',399],
  ['p009','Nintendo Switch OLED','Electronics',349],['p010','LG 27in 4K Monitor','Electronics',599],
  ['p011','Nike Air Max 270','Clothing',150],['p012','Levis 501 Jeans','Clothing',79],
  ['p013','Patagonia Nano Puff','Clothing',229],['p014','Adidas Ultraboost','Clothing',180],
  ['p015','Canada Goose Parka','Clothing',995],['p016','Arcteryx Beta Jacket','Clothing',599],
  ['p017','Lululemon Leggings','Clothing',128],['p018','Ralph Lauren Polo','Clothing',89],
  ['p019','Dyson V15 Vacuum','Home & Garden',699],['p020','Instant Pot Duo','Home & Garden',99],
  ['p021','Breville Espresso Machine','Home & Garden',499],['p022','Dyson Pure Cool Fan','Home & Garden',449],
  ['p023','KitchenAid Stand Mixer','Home & Garden',379],['p024','Ninja Air Fryer XL','Home & Garden',149],
  ['p025','Weber Spirit Grill','Home & Garden',499],['p026','Philips Hue Starter Kit','Home & Garden',179],
  ['p027','Peloton Bike+','Sports',2495],['p028','Wilson Pro Staff Racket','Sports',229],
  ['p029','Manduka PRO Yoga Mat','Sports',120],['p030','Garmin Forerunner 265','Sports',449],
  ['p031','TRX Suspension Trainer','Sports',199],['p032','Hydro Flask 32oz','Sports',45],
  ['p033','La Mer Moisturizing Cream','Beauty',345],['p034','Dyson Airwrap','Beauty',599],
  ['p035','Tatcha Dewy Skin Cream','Beauty',89],['p036','NARS Sheer Glow Foundation','Beauty',49],
  ['p037','Charlotte Tilbury Magic Cream','Beauty',105],
]

const FIRST = ['James','Emma','Oliver','Sophia','Noah','Isabella','Liam','Mia','William','Charlotte','Ethan','Amelia','Mason','Harper','Lucas','Evelyn','Logan','Abigail','Benjamin','Emily']
const LAST = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez','Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin']
const COUNTRIES = ['United States','United States','United States','United States','United Kingdom','United Kingdom','Germany','France','Canada','Canada']
const SEGMENTS = ['consumer','consumer','consumer','smb','smb','mid-market','enterprise']
const STATUSES = ['completed','completed','completed','completed','completed','completed','completed','completed','refunded','cancelled']

function lcg(seed: number) {
  let s = seed >>> 0
  return () => { s = ((s * 1664525) + 1013904223) >>> 0; return s / 0x100000000 }
}

function weightedDate(rng: () => number, year: number): string {
  const weights = [1,1,1.1,1.1,1.2,1.2,1.2,1.3,1.4,1.8,2.4,2.6]
  const total = weights.reduce((a,b)=>a+b,0)
  let roll = rng() * total, month = 0
  for (let i = 0; i < 12; i++) { roll -= weights[i]; if (roll <= 0) { month = i; break } }
  const day = Math.floor(rng() * new Date(year,month+1,0).getDate()) + 1
  const h = Math.floor(rng()*24), m = Math.floor(rng()*60)
  return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')} ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00`
}

export async function GET() {
  const log: string[] = []
  try {
    log.push('Creating schema...')
    for (const s of SCHEMA_STMTS) await run(s)

    const existing = await query<{cnt:number}>('SELECT COUNT(*) as cnt FROM orders')
    const count = Number(existing[0]?.cnt ?? 0)
    log.push(`Orders in DB: ${count}`)

    if (count > 0) {
      return NextResponse.json({ ok: true, message: 'Already seeded', log, count })
    }

    log.push('Seeding customers...')
    const rng = lcg(42)
    const custRows: string[] = []
    for (let i = 0; i < 500; i++) {
      const f = FIRST[Math.floor(rng()*FIRST.length)]
      const l = LAST[Math.floor(rng()*LAST.length)]
      const c = COUNTRIES[Math.floor(rng()*COUNTRIES.length)]
      const seg = SEGMENTS[Math.floor(rng()*SEGMENTS.length)]
      const yr = 2021 + Math.floor(rng()*2)
      const joined = weightedDate(rng, yr)
      custRows.push(`('cust_${String(i).padStart(4,'0')}','${f} ${l}','${f.toLowerCase()}${i}@example.com','${c}','${seg}','${joined}')`)
    }
    for (let i = 0; i < custRows.length; i += 100)
      await run(`INSERT INTO customers VALUES ${custRows.slice(i,i+100).join(',')}`)

    log.push('Seeding products...')
    for (const [id,name,cat,price] of PRODUCTS)
      await run(`INSERT INTO products VALUES (?,?,?,?)`, [id,name,cat,price])

    log.push('Seeding orders...')
    let itemIdx = 0
    for (let yr = 2023; yr <= 2024; yr++) {
      const total = yr === 2023 ? 3500 : 4500
      const orderRows: string[] = [], itemRows: string[] = []
      for (let i = 0; i < total; i++) {
        const oid = `ord_${yr}_${String(i).padStart(5,'0')}`
        const cid = `cust_${String(Math.floor(rng()*500)).padStart(4,'0')}`
        const country = COUNTRIES[Math.floor(rng()*COUNTRIES.length)]
        const status = STATUSES[Math.floor(rng()*STATUSES.length)]
        const dt = weightedDate(rng, yr)
        const nc = Math.floor(rng()*4)+1
        let tot = 0
        for (let j = 0; j < nc; j++) {
          const p = PRODUCTS[Math.floor(rng()*PRODUCTS.length)]
          const qty = Math.floor(rng()*3)+1
          const line = (p[3] as number)*qty
          tot += line
          const iid = `item_${String(itemIdx++).padStart(7,'0')}`
          itemRows.push(`('${iid}','${oid}','${p[0]}','${String(p[1]).replace(/'/g,"''")}','${p[2]}',${qty},${p[3]},${line})`)
        }
        orderRows.push(`('${oid}','${cid}','${status}','${dt}',${tot.toFixed(2)},'${country}')`)
      }
      for (let i = 0; i < orderRows.length; i+=500) await run(`INSERT INTO orders VALUES ${orderRows.slice(i,i+500).join(',')}`)
      for (let i = 0; i < itemRows.length; i+=500) await run(`INSERT INTO order_items VALUES ${itemRows.slice(i,i+500).join(',')}`)
      log.push(`  ${yr}: ${total} orders inserted`)
    }

    const final = await query<{cnt:number}>('SELECT COUNT(*) as cnt FROM orders')
    log.push(`Done. Total orders: ${final[0]?.cnt}`)
    return NextResponse.json({ ok: true, log, count: final[0]?.cnt })
  } catch(err) {
    log.push(`ERROR: ${err}`)
    return NextResponse.json({ ok: false, log, error: String(err) }, { status: 500 })
  }
}
