import { getMenu } from '@/lib/menu'

export const dynamic = 'force-dynamic'

export async function GET() {
  const data = await getMenu()
  return Response.json(data, {
    headers: { 'Cache-Control': 'no-store' },
  })
}