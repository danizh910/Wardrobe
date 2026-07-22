import { GoogleGenAI, Type } from "@google/genai";
import {
  ANLAESSE,
  FARBFAMILIEN,
  KATEGORIEN,
  MUSTER,
  SAISONS,
  type ItemAnalysis,
} from "./types";

const MODEL = "gemini-2.5-flash";

let cachedClient: GoogleGenAI | null = null;

function getClient() {
  if (!cachedClient) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY ist nicht gesetzt (siehe .env.local.example)");
    }
    cachedClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return cachedClient;
}

class RateLimitError extends Error {}
class GeminiUnavailableError extends Error {}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503]);

async function withBackoff<T>(fn: () => Promise<T>, retries = 4): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (err: unknown) {
      const status =
        (err as { status?: number; response?: { status?: number } })?.status ??
        (err as { response?: { status?: number } })?.response?.status;
      const isRetryable = typeof status === "number" && RETRYABLE_STATUS.has(status);
      if (!isRetryable || attempt >= retries) {
        if (status === 429) {
          throw new RateLimitError(
            "Gemini-Tageslimit erreicht. Bitte spaeter erneut versuchen."
          );
        }
        if (isRetryable) {
          throw new GeminiUnavailableError(
            "Gemini ist gerade ueberlastet. Bitte in ein paar Minuten erneut versuchen."
          );
        }
        throw err;
      }
      const delayMs = 2 ** attempt * 1000 + Math.random() * 300;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      attempt += 1;
    }
  }
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenceMatch ? fenceMatch[1] : trimmed;
}

const ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    kategorie: { type: Type.STRING, enum: [...KATEGORIEN] },
    subtyp: { type: Type.STRING },
    farbe: { type: Type.STRING },
    farbfamilie: { type: Type.STRING, enum: [...FARBFAMILIEN] },
    muster: { type: Type.STRING, enum: [...MUSTER] },
    material: { type: Type.STRING },
    formalitaet: { type: Type.INTEGER },
    waermegrad: { type: Type.INTEGER },
    saison: {
      type: Type.ARRAY,
      items: { type: Type.STRING, enum: [...SAISONS] },
    },
  },
  required: [
    "kategorie",
    "subtyp",
    "farbe",
    "farbfamilie",
    "muster",
    "material",
    "formalitaet",
    "waermegrad",
    "saison",
  ],
};

const ITEM_PROMPT = `Analysiere dieses Kleidungsstueck und antworte AUSSCHLIESSLICH mit JSON,
ohne Markdown-Fences und ohne Erklaerung.

{
  "kategorie": "Oberteil" | "Unterteil" | "Schuhe" | "Jacke" | "Accessoire",
  "subtyp": string,
  "farbe": string,
  "farbfamilie": "neutral" | "warm" | "kalt",
  "muster": "uni" | "gestreift" | "kariert" | "gemustert",
  "material": string,
  "formalitaet": 1-5,
  "waermegrad": 1-5,
  "saison": string[]
}`;

export async function analyzeItem(
  imageBase64: string,
  mimeType: string
): Promise<ItemAnalysis> {
  const client = getClient();
  const response = await withBackoff(() =>
    client.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { text: ITEM_PROMPT },
            { inlineData: { mimeType, data: imageBase64 } },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: ITEM_SCHEMA,
      },
    })
  );

  const text = response.text;
  if (!text) throw new Error("Gemini hat keine Antwort geliefert");
  return JSON.parse(stripFences(text)) as ItemAnalysis;
}

export interface OutfitCandidate {
  id: string;
  kategorie: string;
  subtyp: string | null;
  farbe: string | null;
  farbfamilie: string | null;
  muster: string | null;
  formalitaet: number | null;
  waermegrad: number | null;
}

export interface OutfitSuggestion {
  item_ids: string[];
  begruendung: string;
}

const SUGGEST_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    outfits: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item_ids: { type: Type.ARRAY, items: { type: Type.STRING } },
          begruendung: { type: Type.STRING },
        },
        required: ["item_ids", "begruendung"],
      },
    },
  },
  required: ["outfits"],
};

export async function suggestOutfits(
  candidates: OutfitCandidate[],
  anlass: (typeof ANLAESSE)[number],
  temperatur: number,
  regenwahrscheinlichkeit: number
): Promise<OutfitSuggestion[]> {
  const client = getClient();
  const prompt = `Du bist Stilberater. Hier sind verfuegbare Kleidungsstuecke:
${JSON.stringify(candidates)}

Kontext: Anlass = ${anlass}, Temperatur = ${temperatur}°C, Regenwahrscheinlichkeit = ${regenwahrscheinlichkeit}%

Stelle 3 unterschiedliche Outfits zusammen. Regeln:
- Verwende ausschliesslich die oben gelisteten IDs. Erfinde nichts.
- Jedes Outfit braucht mindestens Oberteil, Unterteil und Schuhe.
- Fuege wo sinnvoll 1-2 Accessoires hinzu.
- Achte auf Farbharmonie und ein einheitliches Formalitaetsniveau.
- Die drei Outfits sollen sich deutlich voneinander unterscheiden.

Antworte AUSSCHLIESSLICH mit JSON:
{ "outfits": [ { "item_ids": [string], "begruendung": string } ] }

Die Begruendung ist genau ein Satz auf Deutsch.`;

  const response = await withBackoff(() =>
    client.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: SUGGEST_SCHEMA,
      },
    })
  );

  const text = response.text;
  if (!text) throw new Error("Gemini hat keine Antwort geliefert");
  const parsed = JSON.parse(stripFences(text)) as { outfits: OutfitSuggestion[] };

  const validIds = new Set(candidates.map((c) => c.id));
  return parsed.outfits
    .map((outfit) => ({
      ...outfit,
      item_ids: outfit.item_ids.filter((id) => validIds.has(id)),
    }))
    .filter((outfit) => outfit.item_ids.length > 0);
}

export { RateLimitError, GeminiUnavailableError };
