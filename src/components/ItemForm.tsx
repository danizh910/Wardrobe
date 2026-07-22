"use client";

import {
  FARBFAMILIEN,
  KATEGORIEN,
  MUSTER,
  SAISONS,
  type Farbfamilie,
  type Kategorie,
  type Muster,
  type Saison,
} from "@/lib/types";

export interface ItemFormValues {
  kategorie: Kategorie;
  subtyp: string;
  farbe: string;
  farbfamilie: Farbfamilie;
  muster: Muster;
  material: string;
  formalitaet: number;
  waermegrad: number;
  saison: Saison[];
  notizen: string;
}

export function ItemForm({
  value,
  onChange,
}: {
  value: ItemFormValues;
  onChange: (next: ItemFormValues) => void;
}) {
  function set<K extends keyof ItemFormValues>(key: K, val: ItemFormValues[K]) {
    onChange({ ...value, [key]: val });
  }

  function toggleSaison(s: Saison) {
    const next = value.saison.includes(s)
      ? value.saison.filter((x) => x !== s)
      : [...value.saison, s];
    set("saison", next);
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Kategorie</span>
        <select
          className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
          value={value.kategorie}
          onChange={(e) => set("kategorie", e.target.value as Kategorie)}
        >
          {KATEGORIEN.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Subtyp</span>
        <input
          className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
          value={value.subtyp}
          onChange={(e) => set("subtyp", e.target.value)}
          placeholder="z.B. Hemd, Chino, Sneaker"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Farbe</span>
          <input
            className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
            value={value.farbe}
            onChange={(e) => set("farbe", e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Farbfamilie</span>
          <select
            className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
            value={value.farbfamilie}
            onChange={(e) => set("farbfamilie", e.target.value as Farbfamilie)}
          >
            {FARBFAMILIEN.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Muster</span>
          <select
            className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
            value={value.muster}
            onChange={(e) => set("muster", e.target.value as Muster)}
          >
            {MUSTER.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Material</span>
          <input
            className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
            value={value.material}
            onChange={(e) => set("material", e.target.value)}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">
          Formalitaet: {value.formalitaet} (1 = Sport, 5 = Anzug)
        </span>
        <input
          type="range"
          min={1}
          max={5}
          value={value.formalitaet}
          onChange={(e) => set("formalitaet", Number(e.target.value))}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">
          Waermegrad: {value.waermegrad} (1 = Hochsommer, 5 = Winter)
        </span>
        <input
          type="range"
          min={1}
          max={5}
          value={value.waermegrad}
          onChange={(e) => set("waermegrad", Number(e.target.value))}
        />
      </label>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Saison</span>
        <div className="flex flex-wrap gap-2">
          {SAISONS.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => toggleSaison(s)}
              className={`rounded-full px-3 py-1 text-sm border ${
                value.saison.includes(s)
                  ? "bg-foreground text-background border-foreground"
                  : "border-black/10 dark:border-white/15"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Notizen</span>
        <textarea
          className="rounded-lg border border-black/10 dark:border-white/15 bg-transparent px-3 py-2"
          value={value.notizen}
          onChange={(e) => set("notizen", e.target.value)}
          rows={2}
        />
      </label>
    </div>
  );
}
