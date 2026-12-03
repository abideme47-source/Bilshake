import { OrderReview } from '@/components/order-review'
import { getCachedMenu } from '@/lib/menu'

export default async function OrderPage() {
  const data = await getCachedMenu()
  return <OrderReview allItems={data.items} />
}