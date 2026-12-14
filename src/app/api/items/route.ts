import { randomUUID } from "crypto";
import { requireSession } from "@/lib/auth";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { getSql, DEFAULT_USER_ID } from "@/lib/db";
import { analyzeItem, RateLimitError, GeminiUnavailableError } from "@/lib/gemini";
import type { Item } from "@/lib/types";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function detectImageType(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: "image/png", ext: "png" };
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (buf.length >= 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;
  const sql = getSql();
  const items = (await sql`
    select * from items
    where user_id = ${DEFAULT_USER_ID}
    order by created_at desc
  `) as Item[];
  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;
  const formData = await request.formData();
  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json(
      { error: "Feld 'image' fehlt oder ist keine Datei." },
      { status: 400 }
    );
  }

  if (image.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Bild ist zu gross (max. 8 MB)." }, { status: 413 });
  }

  const arrayBuffer = await image.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  // Trust boundary: the type comes from the file's bytes, never from the client's label.
  const detected = detectImageType(buffer);
  if (!detected) {
    return NextResponse.json({ error: "Nur PNG, JPEG oder WebP erlaubt." }, { status: 415 });
  }
  const contentType = detected.mime;

  const blob = await put(`items/${randomUUID()}.${detected.ext}`, buffer, {
    access: "public",
    contentType,
  });

  let analysis;
  try {
    analysis = await analyzeItem(buffer.toString("base64"), contentType);
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    if (err instanceof GeminiUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  const sql = getSql();
  const [item] = (await sql`
    insert into items (
      user_id, image_url, kategorie, subtyp, farbe, farbfamilie,
      muster, material, formalitaet, waermegrad, saison
    ) values (
      ${DEFAULT_USER_ID}, ${blob.url}, ${analysis.kategorie}, ${analysis.subtyp},
      ${analysis.farbe}, ${analysis.farbfamilie}, ${analysis.muster},
      ${analysis.material}, ${analysis.formalitaet}, ${analysis.waermegrad},
      ${analysis.saison}::text[]
    )
    returning *
  `) as Item[];

  return NextResponse.json({ item }, { status: 201 });
}
