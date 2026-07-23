# Wardrobe

Digitaler Kleiderschrank: Kleidungsstuecke fotografieren, Hintergrund
automatisch entfernen, per Gemini erkennen lassen und darauf basierend
Outfit-Vorschlaege inkl. Wetter/Anlass bekommen.

Single-User-MVP ohne Auth (`user_id = 'default'` fest verdrahtet).

**Live:** https://wardrobe-gray.vercel.app

## Stack

- Next.js 16 (App Router, TypeScript), Tailwind CSS
- Neon (Serverless Postgres) ueber `@neondatabase/serverless`, rohes SQL, keine ORM
- Vercel Blob fuer Bilder
- `@imgly/background-removal` (client-seitig, WASM)
- Google Gemini (`gemini-2.5-flash`) ueber `@google/genai`
- Open-Meteo fuer Wetterdaten (kein API-Key noetig)

## Infrastruktur

| Dienst | Projekt | Details |
|---|---|---|
| Neon | `wardrobe` | Region `aws-eu-central-1`, Postgres 17, gepoolte Connection |
| Vercel | `danizh910s-projects/wardrobe` | Verbunden mit `github.com/danizh910/Wardrobe` |
| Vercel Blob | Store `wardrobe` | Access: public |

## Setup

```bash
npm install
cp .env.local.example .env.local
```

`.env.local` ausfuellen:

| Variable | Beschreibung | Woher |
|---|---|---|
| `DATABASE_URL` | Neon-Connection-String | Neon-Dashboard → Projekt `wardrobe` → Connection Details (gepoolte URI verwenden, Host endet auf `-pooler`) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob Read/Write Token | Vercel-Projekt → Storage → Blob-Store `wardrobe` |
| `GEMINI_API_KEY` | API-Key fuer Gemini | [Google AI Studio](https://aistudio.google.com/apikey) |
| `NEXT_PUBLIC_DEFAULT_LAT` / `NEXT_PUBLIC_DEFAULT_LON` | Standardkoordinaten fuer die Wetterabfrage | Default: Zuerich (47.3769 / 8.5417) |

Fuer den Vercel-Production/Preview-Betrieb sind dieselben Variablen zusaetzlich
im Vercel-Projekt unter Settings → Environment Variables hinterlegt
(`vercel env ls` zum Pruefen, `vercel env add <NAME> <environment>` zum Setzen).

### Migration ausfuehren

Die Migration liegt als reine SQL-Datei in `migrations/001_init.sql`.

Falls `psql` lokal installiert ist:

```bash
psql "$DATABASE_URL" -f migrations/001_init.sql
```

Falls nicht (z.B. in dieser Umgebung): Die WebSocket-basierte
`@neondatabase/serverless`-`Client`-Klasse kann in manchen Netzwerken haengen
bleiben. Zuverlaessiger ist der HTTP-basierte `neon()`-Tagged-Template-Export
(derselbe, den die App selbst benutzt) mit den einzelnen Statements der
Migrationsdatei nacheinander per `sql.query(statement)` ausgefuehrt. Alternativ
den Inhalt von `migrations/001_init.sql` im Neon-Dashboard unter "SQL Editor"
einfuegen und ausfuehren.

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

```bash
git push
vercel deploy --prod
```

Der Vercel-Build laeuft automatisch bei Push auf `main` (GitHub-Integration),
`vercel deploy --prod` triggert es manuell/sofort.

## Bekannte Einschraenkungen

- **Gemini Free Tier hat ein Tageslimit.** Bei Erreichen liefert die API `429`
  (nach ein paar Backoff-Versuchen surfacen wir das als klare Fehlermeldung
  "Gemini-Tageslimit erreicht"). Zusaetzlich wurde beim End-to-End-Test ein
  echter `503 "high demand"` von Gemini beobachtet — `500`/`502`/`503` werden
  seitdem ebenfalls mit exponentiellem Backoff wiederholt (`src/lib/gemini.ts`),
  bevor eine Fehlermeldung an die UI geht.
- **Kein Auth, kein Multi-User.** Alle Daten haengen an `user_id = 'default'`.
  Mit einem zweiten Nutzer wuerde die App sofort brechen — es gibt keine
  Isolation zwischen Nutzern, jeder sieht denselben Kleiderschrank.
- **Kein Retry/Queue fuer Blob-Uploads.** Schlaegt der Gemini-Call nach dem
  Blob-Upload endgueltig fehl, bleibt das Bild verwaist im Blob-Store (kein
  DB-Eintrag). Fuer die Nutzung durch eine Einzelperson unkritisch.
- **Bulk-Erfassung ist seriell.** Jedes Foto durchlaeuft Background-Removal
  (Browser-WASM) und Gemini-Call nacheinander (~5-10s pro Teil).
