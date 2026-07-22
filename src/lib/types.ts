export const KATEGORIEN = [
  "Oberteil",
  "Unterteil",
  "Schuhe",
  "Jacke",
  "Accessoire",
] as const;
export type Kategorie = (typeof KATEGORIEN)[number];

export const FARBFAMILIEN = ["neutral", "warm", "kalt"] as const;
export type Farbfamilie = (typeof FARBFAMILIEN)[number];

export const MUSTER = ["uni", "gestreift", "kariert", "gemustert"] as const;
export type Muster = (typeof MUSTER)[number];

export const SAISONS = ["Fruehling", "Sommer", "Herbst", "Winter"] as const;
export type Saison = (typeof SAISONS)[number];

export const ANLAESSE = ["Alltag", "Arbeit", "Ausgang", "Sport", "Formell"] as const;
export type Anlass = (typeof ANLAESSE)[number];

export interface Item {
  id: string;
  user_id: string;
  image_url: string;
  kategorie: Kategorie;
  subtyp: string | null;
  farbe: string | null;
  farbfamilie: Farbfamilie | null;
  muster: Muster | null;
  material: string | null;
  formalitaet: number | null;
  waermegrad: number | null;
  saison: Saison[] | null;
  notizen: string | null;
  created_at: string;
}

export interface ItemAnalysis {
  kategorie: Kategorie;
  subtyp: string;
  farbe: string;
  farbfamilie: Farbfamilie;
  muster: Muster;
  material: string;
  formalitaet: number;
  waermegrad: number;
  saison: Saison[];
}

export interface Outfit {
  id: string;
  user_id: string;
  item_ids: string[];
  anlass: string | null;
  temperatur: number | null;
  begruendung: string | null;
  created_at: string;
}
