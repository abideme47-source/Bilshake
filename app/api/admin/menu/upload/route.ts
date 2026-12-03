import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { requireAdmin } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BUCKET = "menu-images";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request) {
  const a = await requireAdmin();
  if (!a.ok) return NextResponse.json({ error: "Forbidden" }, { status: a.status });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "Only jpg, png, webp allowed" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File too large (max 5MB)" }, { status: 400 });

  const region = process.env.AWS_REGION!;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3!;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID!;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY!;
  if (!region || !endpoint || !accessKeyId || !secretAccessKey) {
    return NextResponse.json({ error: "S3 credentials not configured" }, { status: 500 });
  }

  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
  const key = `menu/${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const client = new S3Client({ region, endpoint, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true });
  try {
    await client.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: bytes, ContentType: file.type }));
  } catch (e: any) {
    return NextResponse.json({ error: `Upload failed: ${e?.message ?? "unknown"}` }, { status: 500 });
  }

  const url = `${endpoint.replace(/\/$/, "")}/${BUCKET}/${key}`;
  return NextResponse.json({ url });
}