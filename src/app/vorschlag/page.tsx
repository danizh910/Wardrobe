"use client";

import { useEffect, useState } from "react";
import { ANLAESSE, type Anlass, type Item, type Outfit } from "@/lib/types";
import type { WeatherInfo } from "@/lib/weather";

type OutfitResult = Outfit & { items: Item[] };
type Stage = "idle" | "loading" | "error";

const TODAY = new Date().toLocaleDateString("de-CH", {
  day: "2-digit",
  month: "short",
});

export default function VorschlagPage() {
  const [anlass, setAnlass] = useState<Anlass>("Alltag");
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [outfits, setOutfits] = useState<OutfitResult[]>([]);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 1 | -1>>({});

  useEffect(() => {
    fetch("/api/weather")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setWeather(data))
      .catch(() => setWeather(null));
  }, []);

  async function handleSuggest() {
    setStage("loading");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anlass }),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrorMsg(body.error ?? "Vorschlag fehlgeschlagen.");
        setStage("error");
        return;
      }
      setOutfits(body.outfits);
      setWeather(body.weather ?? weather);
      setStage("idle");
    } catch {
      setErrorMsg("Etwas ist schiefgelaufen. Bitte erneut versuchen.");
      setStage("error");
    }
  }

  async function handleFeedback(outfitId: string, bewertung: 1 | -1) {
    setFeedbackGiven((prev) => ({ ...prev, [outfitId]: bewertung }));
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outfit_id: outfitId, bewertung }),
    }).catch(() => {});
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4">
      <h1 className="font-technical text-lg font-bold uppercase tracking-wide">
        Daily Looks
      </h1>

      <label className="flex flex-col gap-1">
        <span className="font-technical text-xs uppercase text-muted">Anlass</span>
        <select
          className="rounded-lg border border-border bg-transparent px-3 py-2"
          value={anlass}
          onChange={(e) => setAnlass(e.target.value as Anlass)}
        >
          {ANLAESSE.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      <div className="font-technical rounded-lg border border-border bg-card p-3 text-xs uppercase">
        {weather ? (
          <span>
            {Math.round(weather.temperatur)}°C · gefuehlt{" "}
            {Math.round(weather.gefuehlteTemperatur)}°C · Regen{" "}
            {weather.regenwahrscheinlichkeit}%
          </span>
        ) : (
          <span className="text-muted">Wetter wird geladen…</span>
        )}
      </div>

      <button
        onClick={handleSuggest}
        disabled={stage === "loading"}
        className="rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {stage === "loading" ? "Wird erstellt…" : "Outfits vorschlagen"}
      </button>

      {stage === "error" && (
        <p className="rounded-lg border border-red-400 bg-card p-3 text-sm text-red-500">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-col gap-4">
        {outfits.map((outfit, i) => (
          <div
            key={outfit.id}
            className="rounded-xl border border-border bg-card p-3"
          >
            <p className="font-technical mb-2 text-[10px] uppercase text-muted">
              Recommended Look {String(i + 1).padStart(2, "0")} · {TODAY}
            </p>
            <div className="flex gap-2 overflow-x-auto">
              {outfit.items.map((item) => (
                <div key={item.id} className="bg-checker h-24 w-24 flex-none rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url}
                    alt={item.subtyp ?? item.kategorie}
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm text-card-foreground">{outfit.begruendung}</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => handleFeedback(outfit.id, 1)}
                disabled={feedbackGiven[outfit.id] !== undefined}
                className={`rounded-full border px-3 py-1 text-sm disabled:opacity-50 ${
                  feedbackGiven[outfit.id] === 1
                    ? "border-green-500 bg-green-500/10"
                    : "border-border"
                }`}
              >
                👍
              </button>
              <button
                onClick={() => handleFeedback(outfit.id, -1)}
                disabled={feedbackGiven[outfit.id] !== undefined}
                className={`rounded-full border px-3 py-1 text-sm disabled:opacity-50 ${
                  feedbackGiven[outfit.id] === -1
                    ? "border-red-500 bg-red-500/10"
                    : "border-border"
                }`}
              >
                👎
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
