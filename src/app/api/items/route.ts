import { randomUUID } from "crypto";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { getSql, DEFAULT_USER_ID } from "@/lib/db";
import { analyzeItem, RateLimitError, GeminiUnavailableError } from "@/lib/gemini";
import type { Item } from "@/lib/types";

export async function GET() {
  const sql = getSql();
  const items = (await sql`
    select * from items
    where user_id = ${DEFAULT_USER_ID}
    order by created_at desc
  `) as Item[];
  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json(
      { error: "Feld 'image' fehlt oder ist keine Datei." },
      { status: 400 }
    );
  }

  const arrayBuffer = await image.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const contentType = image.type || "image/png";

  const blob = await put(`items/${randomUUID()}.png`, buffer, {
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
