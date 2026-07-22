import type { Item } from "./types";

const KATEGORIE_PREFIX: Record<Item["kategorie"], string> = {
  Oberteil: "OBE",
  Unterteil: "UNT",
  Schuhe: "SCH",
  Jacke: "JAC",
  Accessoire: "ACC",
};

export function itemCode(item: Item): string {
  return `${KATEGORIE_PREFIX[item.kategorie]}_${item.id.slice(0, 4).toUpperCase()}`;
}
