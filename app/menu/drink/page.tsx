import { MenuPage } from '@/components/menu-page'
import { getMenu } from '@/lib/menu'

export const dynamic = 'force-dynamic'

export default async function DrinkMenuPage() {
  const data = await getMenu()
  return (
    <MenuPage
      type="drink"
      categories={data.categories}
      items={data.items}
    />
  )
}
