import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireAdmin } from "@/lib/auth/admin";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type Size = { label: string; price?: number };
type AddOn = { label: string; price?: number };
type ItemBody = {
  id?: string;
  nameEn: string;
  nameAm?: string;
  type: "food" | "drink";
  categoryId: string;
  price: number;
  imageUrl?: string;
  descriptionEn?: string;
  ingredients?: string[];
  fasting?: boolean;
  available?: boolean;
  sortOrder?: number;
  suggestedDrinkIds?: string[];
  sizes?: Size[];
  addOns?: AddOn[];
};

function validate(body: ItemBody): string | null {
  if (!body || typeof body !== "object") return "Invalid body";
  if (typeof body.nameEn !== "string" || !body.nameEn.trim()) return "English name required";
  if (body.type !== "food" && body.type !== "drink") return "Type must be food or drink";
  if (typeof body.categoryId !== "string" || !body.categoryId.trim()) return "Category required";
  if (!Number.isInteger(body.price) || body.price < 0) return "Price must be whole number >= 0";
  if (body.sortOrder !== undefined && (!Number.isInteger(body.sortOrder) || body.sortOrder < 0)) return "Sort order must be whole number >= 0";
  return null;
}

async function categoryType(categoryId: string): Promise<string | null> {
  const rows = await sql`SELECT type FROM categories WHERE id = ${categoryId}`;
  return (rows[0] as any)?.type ?? null;
}

export async function POST(req: Request) {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });

  let body: ItemBody;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const err = validate(body);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const catType = await categoryType(body.categoryId);
  if (!catType) return NextResponse.json({ error: "Category not found" }, { status: 400 });
  if (catType !== body.type) return NextResponse.json({ error: "Item type must match category type" }, { status: 400 });

  const id = body.id && body.id.trim() ? body.id.trim() : randomUUID();
  const sizes = (body.sizes ?? []).filter((s) => s.label && s.label.trim());
  const addOns = (body.addOns ?? []).filter((a2) => a2.label && a2.label.trim());

  await sql.transaction((tx) => [
    tx`
      INSERT INTO menu_items (id, name_en, name_am, type, category_id, price, image_url, description_en, ingredients, fasting, available, sort_order, suggested_drink_ids)
      VALUES (${id}, ${body.nameEn.trim()}, ${body.nameAm ?? ""}, ${body.type}, ${body.categoryId}, ${body.price}, ${body.imageUrl ?? ""}, ${body.descriptionEn ?? ""}, ${body.ingredients ?? []}, ${body.fasting ?? false}, ${body.available ?? true}, ${body.sortOrder ?? 0}, ${body.suggestedDrinkIds ?? []})
      ON CONFLICT (id) DO UPDATE SET
        name_en = EXCLUDED.name_en, name_am = EXCLUDED.name_am, type = EXCLUDED.type,
        category_id = EXCLUDED.category_id, price = EXCLUDED.price, image_url = EXCLUDED.image_url,
        description_en = EXCLUDED.description_en, ingredients = EXCLUDED.ingredients,
        fasting = EXCLUDED.fasting, available = EXCLUDED.available, sort_order = EXCLUDED.sort_order,
        suggested_drink_ids = EXCLUDED.suggested_drink_ids
    `,
    tx`DELETE FROM menu_item_sizes WHERE menu_item_id = ${id}`,
    tx`DELETE FROM menu_item_add_ons WHERE menu_item_id = ${id}`,
    ...sizes.map((s) => tx`INSERT INTO menu_item_sizes (menu_item_id, label, price) VALUES (${id}, ${s.label.trim()}, ${Number.isInteger(s.price) && (s.price as number) >= 0 ? s.price : 0})`),
    ...addOns.map((a2) => tx`INSERT INTO menu_item_add_ons (menu_item_id, label, price) VALUES (${id}, ${a2.label.trim()}, ${Number.isInteger(a2.price) && (a2.price as number) >= 0 ? a2.price : 0})`),
  ]);

  return NextResponse.json({ id });
}

export async function DELETE(req: Request) {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });

  let body: { id: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body?.id || typeof body.id !== "string") return NextResponse.json({ error: "id required" }, { status: 400 });

  const refs = await sql`SELECT COUNT(*)::int AS c FROM order_items WHERE menu_item_id = ${body.id}`;
  if (Number((refs[0] as any).c) > 0) {
    return NextResponse.json({ error: "Item is referenced by past orders. Mark it Sold out instead of deleting." }, { status: 409 });
  }

  await sql.transaction((tx) => [
    tx`DELETE FROM menu_item_sizes WHERE menu_item_id = ${body.id}`,
    tx`DELETE FROM menu_item_add_ons WHERE menu_item_id = ${body.id}`,
    tx`DELETE FROM menu_items WHERE id = ${body.id}`,
  ]);

  return NextResponse.json({ ok: true });
}