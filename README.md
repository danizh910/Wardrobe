# Wardrobe

Digitaler Kleiderschrank: Kleidungsstuecke fotografieren, Hintergrund
automatisch entfernen, per Gemini erkennen lassen und darauf basierend
Outfit-Vorschlaege inkl. Wetter/Anlass bekommen.

Single-User-MVP ohne Auth (`user_id = 'default'` fest verdrahtet).

## Stack

- Next.js 16 (App Router, TypeScript), Tailwind CSS
- Neon (Serverless Postgres) ueber `@neondatabase/serverless`, rohes SQL, keine ORM
- Vercel Blob fuer Bilder
- `@imgly/background-removal` (client-seitig, WASM)
- Google Gemini (`gemini-2.5-flash`) ueber `@google/genai`
- Open-Meteo fuer Wetterdaten (kein API-Key noetig)

## Setup

```bash
npm install
cp .env.local.example .env.local
```

`.env.local` ausfuellen:

| Variable | Beschreibung |
|---|---|
| `DATABASE_URL` | Neon-Connection-String (Neon-Dashboard → Connection Details) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob Read/Write Token (Vercel-Projekt → Storage → Blob) |
| `GEMINI_API_KEY` | API-Key aus Google AI Studio |
| `NEXT_PUBLIC_DEFAULT_LAT` / `NEXT_PUBLIC_DEFAULT_LON` | Standardkoordinaten fuer die Wetterabfrage (default: Zuerich) |

### Migration ausfuehren

Die Migration liegt als reine SQL-Datei in `migrations/001_init.sql`. Gegen die
Neon-Datenbank ausfuehren, z.B. mit `psql`:

```bash
psql "$DATABASE_URL" -f migrations/001_init.sql
```

Alternativ ueber die "SQL Editor"-Ansicht im Neon-Dashboard den Inhalt der
Datei einfuegen und ausfuehren.

### Dev-Server starten

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) oeffnen. Ohne gesetzte
`DATABASE_URL`/`BLOB_READ_WRITE_TOKEN`/`GEMINI_API_KEY` schlagen die
jeweiligen Routen mit einer klaren Fehlermeldung fehl, der Rest der App
bleibt lauffaehig.

## Screens

- `/erfassen` — Foto aufnehmen, Hintergrund wird im Browser entfernt,
  Gemini erkennt Kategorie/Farbe/Material etc., Ergebnis editierbar speichern.
- `/` — Kleiderschrank-Grid nach Kategorie, mit Filterpills, Detailansicht
  zum Bearbeiten/Loeschen.
- `/vorschlag` — Anlass waehlen, aktuelles Wetter wird geladen, 3
  Outfit-Vorschlaege als Bild-Collage mit Begruendung und 👍/👎-Feedback.

## Deployment

Ueber Vercel, verbunden mit diesem GitHub-Repo. Die Env-Vars aus
`.env.local.example` muessen im Vercel-Projekt unter Settings → Environment
Variables ebenfalls gesetzt werden.
