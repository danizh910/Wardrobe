"use client";

import { useRef, useState } from "react";
import { removeBackground } from "@imgly/background-removal";
import { resizeImageBlob } from "@/lib/image";
import { ItemForm, type ItemFormValues } from "./ItemForm";
import type { Item } from "@/lib/types";

type Stage = "idle" | "removing-bg" | "analyzing" | "form" | "saving" | "error";

const MAX_EDGE = 1024;

function toFormValues(item: Item): ItemFormValues {
  return {
    kategorie: item.kategorie,
    subtyp: item.subtyp ?? "",
    farbe: item.farbe ?? "",
    farbfamilie: item.farbfamilie ?? "neutral",
    muster: item.muster ?? "uni",
    material: item.material ?? "",
    formalitaet: item.formalitaet ?? 3,
    waermegrad: item.waermegrad ?? 3,
    saison: item.saison ?? [],
    notizen: item.notizen ?? "",
  };
}

export default function ErfassenClient() {
  const [stage, setStage] = useState<Stage>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [form, setForm] = useState<ItemFormValues | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function reset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setItemId(null);
    setForm(null);
    setErrorMsg(null);
    setStage("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleFile(file: File) {
    setErrorMsg(null);
    try {
      setStage("removing-bg");
      const bgRemoved = await removeBackground(file);
      const resized = await resizeImageBlob(bgRemoved, MAX_EDGE);
      setPreviewUrl(URL.createObjectURL(resized));

      setStage("analyzing");
      const formData = new FormData();
      formData.append("image", resized, "item.png");
      const res = await fetch("/api/items", { method: "POST", body: formData });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        if (res.status === 429) {
          setErrorMsg(
            body.error ?? "Gemini-Tageslimit erreicht. Bitte spaeter erneut versuchen."
          );
        } else {
          setErrorMsg(body.error ?? "Erkennung fehlgeschlagen.");
        }
        setStage("error");
        return;
      }

      const { item } = (await res.json()) as { item: Item };
      setItemId(item.id);
      setForm(toFormValues(item));
      setStage("form");
    } catch {
      setErrorMsg("Etwas ist schiefgelaufen. Bitte erneut versuchen.");
      setStage("error");
    }
  }

  async function handleSave() {
    if (!itemId || !form) return;
    setStage("saving");
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setErrorMsg("Speichern fehlgeschlagen.");
        setStage("form");
        return;
      }
      setSavedCount((c) => c + 1);
      reset();
    } catch {
      setErrorMsg("Speichern fehlgeschlagen.");
      setStage("form");
    }
  }

  async function handleDiscard() {
    if (itemId) {
      await fetch(`/api/items/${itemId}`, { method: "DELETE" }).catch(() => {});
    }
    reset();
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="font-technical text-lg font-bold uppercase tracking-wide">
        Add to Archive
      </h1>
      {savedCount > 0 && (
        <p className="font-technical text-xs uppercase text-accent">
          {savedCount} Teil{savedCount === 1 ? "" : "e"} in dieser Session gespeichert.
        </p>
      )}

      {stage === "idle" && (
        <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-card p-10 text-center cursor-pointer">
          <span className="text-4xl">📷</span>
          <span className="font-technical text-sm uppercase">Foto aufnehmen</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </label>
      )}

      {previewUrl && (stage !== "idle") && (
        <div className="bg-checker mx-auto rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Vorschau"
            className="mx-auto max-h-80 object-contain"
          />
        </div>
      )}

      {(stage === "removing-bg" || stage === "analyzing") && (
        <p className="font-technical text-center text-xs uppercase text-muted">
          {stage === "removing-bg"
            ? "Hintergrund wird entfernt…"
            : "Kleidungsstueck wird erkannt…"}
        </p>
      )}

      {stage === "error" && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-400 bg-card p-4">
          <p className="text-sm text-red-500">{errorMsg}</p>
          <button
            onClick={reset}
            className="rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium"
          >
            Erneut versuchen
          </button>
        </div>
      )}

      {stage === "form" && form && (
        <>
          <ItemForm value={form} onChange={setForm} />
          <div className="flex gap-3">
            <button
              onClick={handleDiscard}
              className="flex-1 rounded-lg border border-border px-4 py-2 text-sm font-medium"
            >
              Verwerfen
            </button>
            <button
              onClick={handleSave}
              className="flex-1 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium"
            >
              Speichern
            </button>
          </div>
        </>
      )}

      {stage === "saving" && (
        <p className="font-technical text-center text-xs uppercase text-muted">
          Wird gespeichert…
        </p>
      )}
    </div>
  );
}
