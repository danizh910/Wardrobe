import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getSql, DEFAULT_USER_ID } from "@/lib/db";
import { getCurrentWeather } from "@/lib/weather";
import {
  suggestOutfits,
  RateLimitError,
  GeminiUnavailableError,
  type OutfitCandidate,
} from "@/lib/gemini";
import { ANLAESSE, type Anlass, type Item, type Outfit } from "@/lib/types";

const ANLASS_ZU_FORMALITAET: Record<Anlass, number> = {
  Sport: 1,
  Alltag: 2,
  Ausgang: 3,
  Arbeit: 4,
  Formell: 5,
};

function temperaturZuWaermegrad(temp: number): number {
  if (temp > 22) return 1;
  if (temp >= 15) return 2;
  if (temp >= 8) return 3;
  if (temp >= 0) return 4;
  return 5;
}

export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as { anlass?: string };
  const anlass = body.anlass as Anlass | undefined;

  if (!anlass || !ANLAESSE.includes(anlass)) {
    return NextResponse.json({ error: "Ungueltiger Anlass." }, { status: 400 });
  }

  const weather = await getCurrentWeather();
  const zielWaermegrad = temperaturZuWaermegrad(weather.temperatur);
  const zielFormalitaet = ANLASS_ZU_FORMALITAET[anlass];

  const sql = getSql();
  const candidateItems = (await sql`
    select * from (
      select *, row_number() over (partition by kategorie order by random()) as rn
      from items
      where user_id = ${DEFAULT_USER_ID}
        and (
          kategorie = 'Accessoire'
          or (
            waermegrad between ${zielWaermegrad - 1} and ${zielWaermegrad + 1}
            and formalitaet between ${zielFormalitaet - 1} and ${zielFormalitaet + 1}
          )
        )
    ) sub
    where rn <= 6
  `) as Item[];

  if (candidateItems.length === 0) {
    return NextResponse.json(
      { error: "Keine passenden Kleidungsstuecke fuer diesen Anlass/Wetter gefunden." },
      { status: 422 }
    );
  }

  const candidates: OutfitCandidate[] = candidateItems.map((item) => ({
    id: item.id,
    kategorie: item.kategorie,
    subtyp: item.subtyp,
    farbe: item.farbe,
    farbfamilie: item.farbfamilie,
    muster: item.muster,
    formalitaet: item.formalitaet,
    waermegrad: item.waermegrad,
  }));

  let suggestions;
  try {
    suggestions = await suggestOutfits(
      candidates,
      anlass,
      weather.temperatur,
      weather.regenwahrscheinlichkeit
    );
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    if (err instanceof GeminiUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  const itemsById = new Map(candidateItems.map((item) => [item.id, item]));

  const outfits: (Outfit & { items: Item[] })[] = [];
  for (const suggestion of suggestions) {
    const [row] = (await sql`
      insert into outfits (user_id, item_ids, anlass, temperatur, begruendung)
      values (
        ${DEFAULT_USER_ID}, ${suggestion.item_ids}::uuid[], ${anlass},
        ${weather.temperatur}, ${suggestion.begruendung}
      )
      returning *
    `) as Outfit[];

    outfits.push({
      ...row,
      items: suggestion.item_ids
        .map((id) => itemsById.get(id))
        .filter((item): item is Item => Boolean(item)),
    });
  }

  return NextResponse.json({ outfits, weather });
}
