import { kopiykyToUah } from "./money";

const uah = new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Ціна з копійок у рядок: 12950 → «129,5 ₴», для товару на вагу — «… ₴/кг» */
export function formatPrice(kopiyky: number, unit: "piece" | "kg" = "piece"): string {
  const suffix = unit === "kg" ? " ₴/кг" : " ₴";
  return `${uah.format(kopiykyToUah(kopiyky))}${suffix}`;
}
