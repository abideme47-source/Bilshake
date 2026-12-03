import { MenuPage } from '@/components/menu-page'
import { getMenu } from '@/lib/menu'

export const dynamic = 'force-dynamic'

export default async function FoodMenuPage() {
  const data = await getMenu()
  return (
    <MenuPage
      type="food"
      categories={data.categories}
      items={data.items.filter((it) => it.type === 'food')}
    />
  )
}
