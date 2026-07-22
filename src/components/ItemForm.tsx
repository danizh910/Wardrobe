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
        <span className="font-technical text-xs uppercase text-muted">Kategorie</span>
        <select
          className="rounded-lg border border-border bg-transparent px-3 py-2"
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
        <span className="font-technical text-xs uppercase text-muted">Subtyp</span>
        <input
          className="rounded-lg border border-border bg-transparent px-3 py-2"
          value={value.subtyp}
          onChange={(e) => set("subtyp", e.target.value)}
          placeholder="z.B. Hemd, Chino, Sneaker"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-technical text-xs uppercase text-muted">Farbe</span>
          <input
            className="rounded-lg border border-border bg-transparent px-3 py-2"
            value={value.farbe}
            onChange={(e) => set("farbe", e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-technical text-xs uppercase text-muted">Farbfamilie</span>
          <select
            className="rounded-lg border border-border bg-transparent px-3 py-2"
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
          <span className="font-technical text-xs uppercase text-muted">Muster</span>
          <select
            className="rounded-lg border border-border bg-transparent px-3 py-2"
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
          <span className="font-technical text-xs uppercase text-muted">Material</span>
          <input
            className="rounded-lg border border-border bg-transparent px-3 py-2"
            value={value.material}
            onChange={(e) => set("material", e.target.value)}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="font-technical text-xs uppercase text-muted">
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
        <span className="font-technical text-xs uppercase text-muted">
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
        <span className="font-technical text-xs uppercase text-muted">Saison</span>
        <div className="flex flex-wrap gap-2">
          {SAISONS.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => toggleSaison(s)}
              className={`rounded-full px-3 py-1 text-sm border ${
                value.saison.includes(s)
                  ? "bg-accent text-white border-accent"
                  : "border-border"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="font-technical text-xs uppercase text-muted">Notizen</span>
        <textarea
          className="rounded-lg border border-border bg-transparent px-3 py-2"
          value={value.notizen}
          onChange={(e) => set("notizen", e.target.value)}
          rows={2}
        />
      </label>
    </div>
  );
}
