// Товар на вагу й ціна за одиницю обсягу: чисті функції, усі гроші — у копійках.

import { formatUah } from "./format";

/** Найбільша вага однієї позиції, г: більше — це вже оптове замовлення через менеджера */
export const MAX_GRAMS = 10_000;

/** Швидкі кнопки ваги на сторінці товару, г */
const QUICK_WEIGHTS = [300, 500, 1000, 2000];

export type WeightRules = { minGrams: number; stepGrams: number };

/** Межі з урахуванням кроку: мінімум — найближче кратне кроку не менше minGrams, максимум — не більше MAX_GRAMS */
function bounds({ minGrams, stepGrams }: WeightRules): { min: number; max: number } {
  const step = Math.max(1, stepGrams);
  const min = Math.ceil(Math.max(1, minGrams) / step) * step;
  const max = Math.max(min, Math.floor(MAX_GRAMS / step) * step);
  return { min, max };
}

/** Найменша вага, яку можна купити (minGrams, вирівняний до кроку) */
export const minWeight = (rules: WeightRules): number => bounds(rules).min;

/**
 * Стартова вага на сторінці товару — мінімум товару (а не «популярні» 500 г): покупець бачить
 * найменшу порцію й ціну за неї, а більшу набирає кнопками чи полем
 */
export const startWeight = (rules: WeightRules): number => minWeight(rules);

/** Найбільша вага, яку можна купити (MAX_GRAMS, вирівняний до кроку вниз) */
export const maxWeight = (rules: WeightRules): number => bounds(rules).max;

/**
 * Введена покупцем вага → допустима: округлення до найближчого кратного кроку,
 * потім обмеження мінімумом і MAX_GRAMS. Не число — мінімум.
 */
export function normalizeGrams(grams: number, rules: WeightRules): number {
  const { min, max } = bounds(rules);
  if (!Number.isFinite(grams)) return min;
  const step = Math.max(1, rules.stepGrams);
  const rounded = Math.round(grams / step) * step;
  return Math.min(max, Math.max(min, rounded));
}

/** Текст з поля ваги → число грамів; лише цифри (пробіли ігноруються), інакше null */
export function parseGrams(text: string): number | null {
  const digits = text.replace(/\s/g, "");
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

/** Показ ваги: 750 → «750 г», 1250 → «1,25 кг», 2000 → «2 кг» (кома, без зайвих нулів) */
export function formatWeight(grams: number): string {
  if (grams < 1000) return `${grams} г`;
  const kg = (grams / 1000).toFixed(3).replace(/\.?0+$/, "").replace(".", ",");
  return `${kg} кг`;
}

/** Швидкі кнопки: лише ті, що не менші за мінімум, кратні кроку й у межах MAX_GRAMS */
export function quickWeights(rules: WeightRules): number[] {
  const { min, max } = bounds(rules);
  const step = Math.max(1, rules.stepGrams);
  return QUICK_WEIGHTS.filter((g) => g >= min && g <= max && g % step === 0);
}

/** Сума за вагу, коп.: ціна за 1 кг × грами / 1000, округлення до копійки */
export function weightTotalKopiyky(pricePerKgKopiyky: number, grams: number): number {
  return Math.round((pricePerKgKopiyky * grams) / 1000);
}

export type PackUnit = "g" | "ml";

/** Ціна за 1 кг (для г) або 1 л (для мл), коп.; немає обсягу — null (ціну за одиницю не показуємо) */
export function unitPriceKopiyky(
  priceKopiyky: number,
  packAmount: number | null | undefined,
  packUnit: PackUnit | null | undefined,
): { kopiyky: number; per: "кг" | "л" } | null {
  if (!packAmount || packAmount <= 0) return null;
  return { kopiyky: Math.round((priceKopiyky * 1000) / packAmount), per: packUnit === "ml" ? "л" : "кг" };
}

/** «344,50 ₴ за кг» */
export const formatUnitPrice = (unit: { kopiyky: number; per: "кг" | "л" }): string =>
  `${formatUah(unit.kopiyky)} ₴ за ${unit.per}`;
