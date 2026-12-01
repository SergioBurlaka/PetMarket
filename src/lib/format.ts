const uah = new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Ціна з копійок у рядок: 12950 → «129,5 ₴», для товару на вагу — «… ₴/кг» */
export function formatPrice(kopiyky: number | null, unit: "piece" | "kg" = "piece"): string {
  const suffix = unit === "kg" ? " ₴/кг" : " ₴";
  if (kopiyky === null) return `[ціна]${suffix}`;
  return `${uah.format(kopiyky / 100)}${suffix}`;
}
