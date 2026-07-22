"use client";

import { useMemo, useState } from "react";
import { KATEGORIEN, type Item, type Kategorie } from "@/lib/types";
import { itemCode } from "@/lib/format";
import { ItemForm, type ItemFormValues } from "./ItemForm";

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

export function KleiderschrankGrid({ initialItems }: { initialItems: Item[] }) {
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState<Kategorie | "Alle">("Alle");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<ItemFormValues | null>(null);
  const [saving, setSaving] = useState(false);

  const selected = items.find((i) => i.id === selectedId) ?? null;

  const kategorienMitAnzahl = useMemo(
    () =>
      KATEGORIEN.map((k) => ({
        kategorie: k,
        count: items.filter((i) => i.kategorie === k).length,
      })).filter((k) => k.count > 0),
    [items]
  );

  const visibleItems =
    filter === "Alle" ? items : items.filter((i) => i.kategorie === filter);

  function openDetail(item: Item) {
    setSelectedId(item.id);
    setForm(toFormValues(item));
  }

  function closeDetail() {
    setSelectedId(null);
    setForm(null);
  }

  async function handleSave() {
    if (!selected || !form) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/items/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const { item } = (await res.json()) as { item: Item };
        setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
        closeDetail();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/items/${selected.id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== selected.id));
        closeDetail();
      }
    } finally {
      setSaving(false);
    }
  }

  if (items.length === 0) {
    return (
      <p className="text-center text-muted">
        Noch keine Kleidungsstuecke erfasst. Geh zu &quot;Add&quot;, um loszulegen.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("Alle")}
          className={`font-technical rounded-full border px-3 py-1 text-xs uppercase ${
            filter === "Alle"
              ? "border-foreground bg-foreground text-background"
              : "border-border text-muted"
          }`}
        >
          [Alle]
        </button>
        {kategorienMitAnzahl.map(({ kategorie, count }) => (
          <button
            key={kategorie}
            onClick={() => setFilter(kategorie)}
            className={`font-technical rounded-full border px-3 py-1 text-xs uppercase ${
              filter === kategorie
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted"
            }`}
          >
            [{kategorie} {count}]
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {visibleItems.map((item) => (
          <button
            key={item.id}
            onClick={() => openDetail(item)}
            className="rounded-xl border border-border bg-card text-left overflow-hidden"
          >
            <div className="bg-checker aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image_url}
                alt={item.subtyp ?? item.kategorie}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="px-2 py-1.5">
              <p className="font-technical text-[10px] text-accent">
                {itemCode(item)}
              </p>
              <p className="truncate text-xs text-card-foreground">
                {item.subtyp || item.kategorie}
                {item.farbe ? ` // ${item.farbe}` : ""}
              </p>
            </div>
          </button>
        ))}
      </div>

      {selected && form && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-card p-4 text-card-foreground">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-technical text-sm uppercase text-muted">
                {itemCode(selected)}
              </h2>
              <button onClick={closeDetail} className="text-xl leading-none">
                ✕
              </button>
            </div>
            <div className="bg-checker mx-auto mb-3 max-h-56 rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selected.image_url}
                alt={selected.subtyp ?? selected.kategorie}
                className="mx-auto max-h-56 object-contain"
              />
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <span className="font-technical rounded-md border border-border px-2 py-0.5 text-[10px] uppercase text-muted">
                [Kategorie: {selected.kategorie}]
              </span>
              {selected.farbe && (
                <span className="font-technical rounded-md border border-border px-2 py-0.5 text-[10px] uppercase text-muted">
                  [Farbe: {selected.farbe}]
                </span>
              )}
            </div>
            <ItemForm value={form} onChange={setForm} />
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleDelete}
                disabled={saving}
                className="flex-1 rounded-lg border border-red-400 text-red-500 px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Loeschen
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
