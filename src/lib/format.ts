import { kopiykyToUah } from "./money";

// Цілі гривні — без копійок («689 ₴»), дробові — завжди з двома знаками («109,50 ₴», не «109,5 ₴»)
const wholeUah = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 });
const fractionalUah = new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Сума з копійок без знака валюти: 12950 → «129,50», 68900 → «689» */
export function formatUah(kopiyky: number): string {
  const uah = kopiykyToUah(kopiyky);
  return kopiyky % 100 === 0 ? wholeUah.format(uah) : fractionalUah.format(uah);
}

/** Ціна з копійок у рядок: 12950 → «129,50 ₴», для товару на вагу — «… ₴/кг» */
export function formatPrice(kopiyky: number, unit: "piece" | "kg" = "piece"): string {
  const suffix = unit === "kg" ? " ₴/кг" : " ₴";
  return `${formatUah(kopiyky)}${suffix}`;
}
