import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireAdmin } from "@/lib/auth/admin";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });
  const rows = await sql`SELECT id, name_en AS "nameEn", name_am AS "nameAm", type FROM categories ORDER BY type, name_en`;
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });
  let body: { nameEn: string; nameAm?: string; type: "food" | "drink" };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body?.nameEn?.trim()) return NextResponse.json({ error: "English name required" }, { status: 400 });
  if (body.type !== "food" && body.type !== "drink") return NextResponse.json({ error: "Type must be food or drink" }, { status: 400 });
  const id = randomUUID();
  await sql`INSERT INTO categories (id, name_en, name_am, type) VALUES (${id}, ${body.nameEn.trim()}, ${body.nameAm ?? ""}, ${body.type})`;
  return NextResponse.json({ id });
}

export async function PATCH(req: Request) {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });
  let body: { id: string; nameEn?: string; nameAm?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body?.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  if (body.nameEn !== undefined && !body.nameEn.trim()) return NextResponse.json({ error: "English name required" }, { status: 400 });
  await sql`UPDATE categories SET name_en = COALESCE(${body.nameEn ?? null}, name_en), name_am = COALESCE(${body.nameAm ?? null}, name_am) WHERE id = ${body.id}`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });
  let body: { id: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body?.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const refs = await sql`SELECT COUNT(*)::int AS c FROM menu_items WHERE category_id = ${body.id}`;
  if (Number((refs[0] as any).c) > 0) return NextResponse.json({ error: "Category is not empty" }, { status: 409 });
  await sql`DELETE FROM categories WHERE id = ${body.id}`;
  return NextResponse.json({ ok: true });
}