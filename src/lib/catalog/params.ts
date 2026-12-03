// Параметри каталогу в URL ↔ нормалізовані фільтри. Стан фільтрів живе лише в URL:
// посилання відкривається в тому ж стані, «назад» у браузері повертає попередній.
//
// URL: ?animal=cat&brand=optimeal&brand=miau&unit=kg&price_from=100&price_to=500
//      &in_stock=1&badge=promo&sort=price_asc&page=2   (ціна — у гривнях, як в UI)
// Пошук /search — ті самі параметри плюс ?q=<запит> (першим).

import { uahToKopiyky } from "@/lib/money";

import { cleanQuery } from "./search";

export const SORTS = ["popular", "price_asc", "price_desc", "new"] as const;
export type CatalogSort = (typeof SORTS)[number];
export const DEFAULT_SORT: CatalogSort = "popular";

export const BADGES = ["promo", "new", "hit"] as const;
export type CatalogBadge = (typeof BADGES)[number];

export type CatalogFilters = {
  /** Пошуковий запит (як для показу, без зайвих пробілів); лише на /search, інакше null */
  q: string | null;
  animals: string[];
  brands: string[];
  unit: "piece" | "kg" | null;
  /** Межі ціни в копійках (в URL — гривні) */
  priceFrom: number | null;
  priceTo: number | null;
  inStock: boolean;
  badge: CatalogBadge | null;
  sort: CatalogSort;
  page: number;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Відомі slug — невідомі значення з URL ігноруються */
export type KnownSlugs = { animals: readonly string[]; brands: readonly string[] };

const list = (value: string | string[] | undefined): string[] =>
  (Array.isArray(value) ? value : value ? [value] : []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

const oneOf = <T extends string>(value: string | undefined, allowed: readonly T[]): T | null =>
  allowed.includes(value as T) ? (value as T) : null;

/** Гривні з URL → копійки; від'ємне, порожнє чи не число — null */
function parsePrice(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const uah = Number(value.replace(",", "."));
  return Number.isFinite(uah) && uah >= 0 ? uahToKopiyky(uah) : null;
}

/** Номер сторінки: не число, 0 чи від'ємне — перша сторінка (а не 404) */
function parsePage(value: string | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

const unique = (values: string[]) => [...new Set(values)];

/** withQuery — сторінка пошуку; на каталозі, категоріях і тваринах ?q ігнорується */
export function parseCatalogParams(params: RawSearchParams, known: KnownSlugs, { withQuery = false } = {}): CatalogFilters {
  let priceFrom = parsePrice(first(params.price_from));
  let priceTo = parsePrice(first(params.price_to));
  // «від 500 до 100» — найімовірніше переплутані поля, а не порожній результат
  if (priceFrom !== null && priceTo !== null && priceFrom > priceTo) [priceFrom, priceTo] = [priceTo, priceFrom];

  return {
    q: withQuery ? cleanQuery(first(params.q)) : null,
    animals: unique(list(params.animal).filter((s) => known.animals.includes(s))),
    brands: unique(list(params.brand).filter((s) => known.brands.includes(s))),
    unit: oneOf(first(params.unit), ["piece", "kg"] as const),
    priceFrom,
    priceTo,
    inStock: first(params.in_stock) === "1",
    badge: oneOf(first(params.badge), BADGES),
    sort: oneOf(first(params.sort), SORTS) ?? DEFAULT_SORT,
    page: parsePage(first(params.page)),
  };
}

/** Копійки → рядок гривень для URL і полів вводу: 12950 → «129.5» */
export const kopiykyToUahParam = (kopiyky: number): string => String(kopiyky / 100);

/**
 * Фільтри → query string (без «?»). Значення за замовчуванням не пишуться, порядок сталий —
 * одне й те саме посилання для однакових фільтрів (канонічні URL, кеш).
 */
export function toSearchParams(filters: CatalogFilters): string {
  const sp = new URLSearchParams();
  // Запит — першим: його видно на початку адреси, і кожне посилання фільтрів його зберігає
  if (filters.q) sp.set("q", filters.q);
  for (const animal of filters.animals) sp.append("animal", animal);
  for (const brand of filters.brands) sp.append("brand", brand);
  if (filters.unit) sp.set("unit", filters.unit);
  if (filters.priceFrom !== null) sp.set("price_from", kopiykyToUahParam(filters.priceFrom));
  if (filters.priceTo !== null) sp.set("price_to", kopiykyToUahParam(filters.priceTo));
  if (filters.inStock) sp.set("in_stock", "1");
  if (filters.badge) sp.set("badge", filters.badge);
  if (filters.sort !== DEFAULT_SORT) sp.set("sort", filters.sort);
  if (filters.page > 1) sp.set("page", String(filters.page));
  return sp.toString();
}

export const EMPTY_FILTERS: CatalogFilters = {
  q: null,
  animals: [],
  brands: [],
  unit: null,
  priceFrom: null,
  priceTo: null,
  inStock: false,
  badge: null,
  sort: DEFAULT_SORT,
  page: 1,
};

/** Чи звужено вибір (запит, сортування й сторінка — не фільтри) */
export const hasActiveFilters = (f: CatalogFilters): boolean =>
  f.animals.length > 0 || f.brands.length > 0 || f.unit !== null || f.priceFrom !== null || f.priceTo !== null || f.inStock || f.badge !== null;

/** Скільки фільтрів увімкнено — для кнопки «Фільтри (N)» на мобільному */
export const activeFilterCount = (f: CatalogFilters): number =>
  f.animals.length + f.brands.length + (f.unit ? 1 : 0) + (f.priceFrom !== null || f.priceTo !== null ? 1 : 0) + (f.inStock ? 1 : 0) + (f.badge ? 1 : 0);
