"use client";

import { useState } from "react";
import { KATEGORIEN, type Item } from "@/lib/types";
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<ItemFormValues | null>(null);
  const [saving, setSaving] = useState(false);

  const selected = items.find((i) => i.id === selectedId) ?? null;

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
      <p className="text-center text-black/60 dark:text-white/60">
        Noch keine Kleidungsstuecke erfasst. Geh zu &quot;Erfassen&quot;, um loszulegen.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {KATEGORIEN.map((kategorie) => {
        const kategorieItems = items.filter((i) => i.kategorie === kategorie);
        if (kategorieItems.length === 0) return null;
        return (
          <section key={kategorie}>
            <h2 className="mb-2 text-sm font-medium text-black/60 dark:text-white/60">
              {kategorie} ({kategorieItems.length})
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {kategorieItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => openDetail(item)}
                  className="aspect-square rounded-lg border border-black/10 dark:border-white/15 bg-[conic-gradient(#e5e5e5_0_25%,#fff_0_50%)] bg-[length:16px_16px] overflow-hidden"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url}
                    alt={item.subtyp ?? item.kategorie}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          </section>
        );
      })}

      {selected && form && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-background p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Details</h2>
              <button onClick={closeDetail} className="text-xl leading-none">
                ✕
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.image_url}
              alt={selected.subtyp ?? selected.kategorie}
              className="mx-auto mb-4 max-h-56 rounded-xl bg-[conic-gradient(#e5e5e5_0_25%,#fff_0_50%)] bg-[length:16px_16px] object-contain"
            />
            <ItemForm value={form} onChange={setForm} />
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleDelete}
                disabled={saving}
                className="flex-1 rounded-lg border border-red-300 text-red-600 px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Loeschen
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 rounded-lg bg-foreground text-background px-4 py-2 text-sm font-medium disabled:opacity-50"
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
