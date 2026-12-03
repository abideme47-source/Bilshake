import { OrderReview } from '@/components/order-review'
import { getMenu } from '@/lib/menu'

export const dynamic = 'force-dynamic'

export default async function OrderPage() {
  const data = await getMenu()
  return <OrderReview allItems={data.items} />
}