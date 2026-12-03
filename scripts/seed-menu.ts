import { config } from 'dotenv';
config({ path: '.env.local' });

import { categories } from '../data/categories';
import { menuItems } from '../data/menu';

async function main() {
  const { sql } = await import('../lib/db');

  for (const category of categories) {
    await sql`
      INSERT INTO categories (id, name_en, name_am, type)
      VALUES (${category.id}, ${category.nameEn}, ${category.nameAm}, ${category.type})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  console.log(`Seeded ${categories.length} categories.`);

  for (const item of menuItems) {
    await sql`
      INSERT INTO menu_items (
        id, name_en, name_am, type, category_id, price, image_url,
        description_en, ingredients, fasting, available, sort_order, suggested_drink_ids
      )
      VALUES (
        ${item.id}, ${item.nameEn}, ${item.nameAm}, ${item.type}, ${item.categoryId},
        ${item.price}, ${item.imageUrl}, ${item.descriptionEn}, ${item.ingredients ?? []},
        ${item.fasting}, ${item.available}, ${item.sortOrder ?? 0}, ${item.suggestedDrinkIds ?? []}
      )
      ON CONFLICT (id) DO NOTHING
    `;

    if (item.sizes?.length) {
      for (const size of item.sizes) {
        await sql`
          INSERT INTO menu_item_sizes (menu_item_id, label, price)
          VALUES (${item.id}, ${size.label}, ${size.price})
          ON CONFLICT DO NOTHING
        `;
      }
    }

    if (item.addOns?.length) {
      for (const addOn of item.addOns) {
        await sql`
          INSERT INTO menu_item_add_ons (menu_item_id, label, price)
          VALUES (${item.id}, ${addOn.label}, ${addOn.price})
          ON CONFLICT DO NOTHING
        `;
      }
    }
  }
  console.log(`Seeded ${menuItems.length} menu items.`);

  const existing = await sql`SELECT id, name_en FROM menu_items ORDER BY id`;
  const seededIds = new Set(menuItems.map((i) => i.id));
  const leftovers = existing.filter((row) => !seededIds.has(row.id));
  if (leftovers.length) {
    console.log('Rows in DB not in seed list:');
    for (const row of leftovers) console.log(`  - ${row.id} (${row.name_en})`);
  } else {
    console.log('No leftover rows.');
  }

  console.log('Seed complete.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});