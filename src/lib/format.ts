import { kopiykyToUah } from "./money";

// Цілі гривні — без копійок («689 ₴»), дробові — завжди з двома знаками («109,50 ₴», не «109,5 ₴»)
const wholeUah = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 });
const fractionalUah = new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Сума з копійок без знака валюти: 12950 → «129,50», 68900 → «689» */
export function formatUah(kopiyky: number): string {
  const uah = kopiykyToUah(kopiyky);
  return kopiyky % 100 === 0 ? wholeUah.format(uah) : fractionalUah.format(uah);
}

// Число (з комою чи крапкою) + пробіли + одиниця, після якої не йде літера: «500 г», «3,8 л», «60 см»,
// але не «5 гр» чи «2 мисочки». Довші одиниці стоять першими, щоб «кг» не розпізнавалось як «г».
const NUMBER_UNIT = /(\d)\s+(кг|мл|см|мм|шт|г|л|м)(?![\p{L}\d])/gu;

/**
 * Нерозривний пробіл між числом і одиницею в назві товару: «Корм, 1,5 кг» не розірветься
 * на «1,5» в кінці рядка й «кг» на початку наступного. Лише для показу — дані й SEO не змінюються.
 */
export function bindUnits(text: string): string {
  return text.replace(NUMBER_UNIT, "$1 $2");
}

/** Ціна з копійок у рядок: 12950 → «129,50 ₴», для товару на вагу — «… ₴/кг» */
export function formatPrice(kopiyky: number, unit: "piece" | "kg" = "piece"): string {
  const suffix = unit === "kg" ? " ₴/кг" : " ₴";
  return `${formatUah(kopiyky)}${suffix}`;
}
