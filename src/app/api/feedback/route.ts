import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getSql } from "@/lib/db";

export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as {
    outfit_id?: string;
    bewertung?: number;
  };

  if (!body.outfit_id || (body.bewertung !== 1 && body.bewertung !== -1)) {
    return NextResponse.json({ error: "Ungueltige Anfrage." }, { status: 400 });
  }

  const sql = getSql();
  const [feedback] = await sql`
    insert into feedback (outfit_id, bewertung)
    values (${body.outfit_id}, ${body.bewertung})
    returning *
  `;

  return NextResponse.json({ feedback }, { status: 201 });
}
