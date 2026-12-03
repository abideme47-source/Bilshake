import { createHash } from 'node:crypto'
import { sql } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const raw = process.env.DATABASE_URL ?? ''
  let host = ''
  try {
    host = new URL(raw).hostname
  } catch {
    host = ''
  }
  const dbHash = createHash('sha256').update(host).digest('hex').slice(0, 8)

  const [row] = await sql`
    SELECT
      COUNT(*)::int AS "menuItems",
      COUNT(*) FILTER (WHERE available = false)::int AS "unavailable",
      COALESCE(SUM(price), 0)::float AS "priceSum"
    FROM menu_items
  `

  return Response.json(
    {
      dbHash,
      menuItems: row?.menuItems ?? 0,
      unavailable: row?.unavailable ?? 0,
      priceSum: row?.priceSum ?? 0,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}