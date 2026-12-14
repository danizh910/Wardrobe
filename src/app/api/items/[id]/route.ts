import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getSql, DEFAULT_USER_ID } from "@/lib/db";
import type { Item } from "@/lib/types";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/items/[id]">
) {
  const denied = await requireSession();
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = (await request.json()) as Partial<Item>;

  const sql = getSql();
  const [item] = (await sql`
    update items set
      kategorie = ${body.kategorie},
      subtyp = ${body.subtyp ?? null},
      farbe = ${body.farbe ?? null},
      farbfamilie = ${body.farbfamilie ?? null},
      muster = ${body.muster ?? null},
      material = ${body.material ?? null},
      formalitaet = ${body.formalitaet ?? null},
      waermegrad = ${body.waermegrad ?? null},
      saison = ${body.saison ?? null}::text[],
      notizen = ${body.notizen ?? null}
    where id = ${id} and user_id = ${DEFAULT_USER_ID}
    returning *
  `) as Item[];

  if (!item) {
    return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/items/[id]">
) {
  const denied = await requireSession();
  if (denied) return denied;
  const { id } = await ctx.params;
  const sql = getSql();
  const [item] = (await sql`
    delete from items
    where id = ${id} and user_id = ${DEFAULT_USER_ID}
    returning id
  `) as { id: string }[];

  if (!item) {
    return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
