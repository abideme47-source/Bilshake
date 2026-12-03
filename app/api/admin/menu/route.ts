import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });

  const [categories, items, sizes, addOns] = await Promise.all([
    sql`SELECT id, name_en AS "nameEn", name_am AS "nameAm", type FROM categories ORDER BY type, name_en`,
    sql`SELECT id, name_en AS "nameEn", name_am AS "nameAm", type, category_id AS "categoryId", price, image_url AS "imageUrl", description_en AS "descriptionEn", ingredients, fasting, available, sort_order AS "sortOrder", suggested_drink_ids AS "suggestedDrinkIds" FROM menu_items ORDER BY sort_order, name_en`,
    sql`SELECT menu_item_id AS "menuItemId", label, price FROM menu_item_sizes ORDER BY menu_item_id, id`,
    sql`SELECT menu_item_id AS "menuItemId", label, price FROM menu_item_add_ons ORDER BY menu_item_id, id`,
  ]);

  const sizeMap = new Map<string, { label: string; price: number }[]>();
  for (const s of sizes as any[]) {
    const arr = sizeMap.get(s.menuItemId) ?? [];
    arr.push({ label: s.label, price: Number(s.price) });
    sizeMap.set(s.menuItemId, arr);
  }
  const addOnMap = new Map<string, { label: string; price: number }[]>();
  for (const a2 of addOns as any[]) {
    const arr = addOnMap.get(a2.menuItemId) ?? [];
    arr.push({ label: a2.label, price: Number(a2.price) });
    addOnMap.set(a2.menuItemId, arr);
  }

  const mappedItems = (items as any[]).map((it) => ({
    id: it.id,
    nameEn: it.nameEn,
    nameAm: it.nameAm,
    type: it.type,
    categoryId: it.categoryId,
    price: Number(it.price),
    imageUrl: it.imageUrl,
    descriptionEn: it.descriptionEn,
    ingredients: it.ingredients ?? [],
    fasting: it.fasting,
    available: it.available,
    sortOrder: Number(it.sortOrder ?? 0),
    suggestedDrinkIds: it.suggestedDrinkIds ?? [],
    sizes: sizeMap.get(it.id) ?? [],
    addOns: addOnMap.get(it.id) ?? [],
  }));

  return NextResponse.json({
    categories: categories.map((c: any) => ({ id: c.id, nameEn: c.nameEn, nameAm: c.nameAm, type: c.type })),
    items: mappedItems,
  });
}