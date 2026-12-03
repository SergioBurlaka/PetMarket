// Пошук товарів: запит з URL → слова → умова Payload. Чисті функції: тестуються без БД.
//
// Без повнотекстового пошуку: кожне слово (з відрізаним закінченням) шукається підрядком
// (Payload `like` на Postgres — ILIKE '%…%', без урахування регістру) у назві, назві бренду
// й артикулах. Усі слова мають знайтися — «корм котів» не покаже корм для собак.

import type { Where } from "payload";

/** Найдовший запит; довше — обрізається (і в полі шапки maxLength такий самий) */
export const QUERY_MAX = 100;
/** Скільки символів запиту показувати в заголовку, далі — «…» */
export const QUERY_TITLE_MAX = 60;
/** Скільки слів запиту шукати — решта ігнорується */
const MAX_TERMS = 6;

/** Службові слова не звужують пошук: «корм для котів» = «корм котів» */
const STOPWORDS = new Set(["для", "та", "на", "від", "до", "під", "без", "або", "із", "зі"]);

/** Закінчення від найдовших — відрізається найдовше, що підходить */
const ENDINGS = [
  "ами", "ями", "ого", "ому", "ими", "ові",
  "ів", "їв", "ам", "ям", "ах", "ях", "ою", "ею", "ей", "ий", "ій", "ої", "их", "им",
  "а", "я", "у", "ю", "і", "и", "е", "о", "ь",
].sort((a, b) => b.length - a.length);
/** Мінімум літер, що лишається після відрізання закінчення: «сіно» → «сін», але «пес» — як є */
const MIN_STEM = 3;

/**
 * Синоніми й чергування в корені, які відрізання закінчень не зводить: «кіт» ≠ «кот(ів)».
 * Ключі — слова, як їх набирають (основа обчислюється нижче тим самим stem); значення — основа,
 * що є підрядком назв у каталозі. «хом'як» → «хом'я»: щоб знайти й «хом'ячків».
 */
const SYNONYMS: Record<string, string> = {
  кіт: "кот",
  кішка: "кот",
  киця: "кот",
  котик: "кот",
  пес: "собак",
  песик: "собак",
  цуценя: "цуцен",
  цуценят: "цуцен",
  кошеня: "кошен",
  кошенят: "кошен",
  папужка: "папуг",
  хомяк: "хом'я",
  "хом'як": "хом'я",
};

/**
 * Запит з URL у вигляд для показу: без зайвих пробілів, до QUERY_MAX символів.
 * Порожній (чи лише зі службових символів) — null: шукати нічого.
 */
export function cleanQuery(raw: string | null | undefined): string | null {
  const q = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, QUERY_MAX).trim();
  // Перевіряємо вже обрізаний: «%%%…%корм» довжиною понад 100 не має стати запитом без слів
  return normalizeQuery(q) === null ? null : q;
}

/**
 * Запит для порівняння: нижній регістр, один вид апострофа, без `%` `_` `\` (у `like` це
 * шаблони — «50%» не має знаходити все), російські ё/ы/э — як українські е/и/е.
 */
export function normalizeQuery(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const q = raw
    .toLowerCase()
    .replace(/[’ʼ`‘]/g, "'")
    .replace(/[%_\\]/g, " ")
    .replace(/ё/g, "е")
    .replace(/ы/g, "и")
    .replace(/э/g, "е")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, QUERY_MAX)
    .trim();
  return q || null;
}

/**
 * Слова для пошуку: від 2 літер, без службових, не більше MAX_TERMS.
 * Запит лише зі службових слів («для») чи однолітерних — шукаємо ті, що є, а не нічого.
 */
export function queryTerms(q: string): string[] {
  const words = q.split(" ").filter(Boolean);
  const long = words.filter((w) => w.length >= 2);
  const meaningful = long.filter((w) => !STOPWORDS.has(w));
  const terms = meaningful.length > 0 ? meaningful : long.length > 0 ? long : words;
  return [...new Set(terms)].slice(0, MAX_TERMS);
}

/**
 * Основа слова — відрізане відмінкове закінчення: «котів», «кота», «коти» → «кот».
 * Числа й латиниця (бренди, артикули) — без змін.
 */
export function stem(word: string): string {
  if (/[\da-z]/.test(word)) return word;
  const ending = ENDINGS.find((e) => word.endsWith(e) && word.length - e.length >= MIN_STEM);
  return ending ? word.slice(0, -ending.length) : word;
}

/** Основа → основа зі словника синонімів (ключі SYNONYMS теж зведені до основи: «кішки» = «кішка») */
const SYNONYM_STEMS = new Map(Object.entries(SYNONYMS).map(([word, target]) => [stem(word), target]));

/**
 * Основа для пошуку в назві: stem, а потім словник синонімів, якщо основа в ньому є —
 * «кіт», «кішки», «котик» → «кот»; «песика» → «собак»; решта — як stem.
 */
export function searchStem(word: string): string {
  const base = stem(word);
  return SYNONYM_STEMS.get(base) ?? base;
}

/**
 * Шаблон like для назви: апостроф → `_` (будь-який один символ), бо в назві з адмінки він може бути
 * будь-яким (' ’ ʼ). Свого `_` у запиті бути не може — normalizeQuery його прибирає.
 */
const textPattern = (term: string): string => searchStem(term).replace(/'/g, "_");

/**
 * Кожне слово має знайтися хоча б в одному полі: основа — у назві чи бренді,
 * слово цілком — в артикулі товару чи фасування. Без слів — null (умови немає).
 */
export function buildSearchWhere(terms: string[]): Where | null {
  if (terms.length === 0) return null;
  return {
    and: terms.map((term): Where => ({
      or: [
        { title: { like: textPattern(term) } },
        { "brand.name": { like: textPattern(term) } },
        { sku: { like: term } },
        { "variants.sku": { like: term } },
      ],
    })),
  };
}

/** Запит для заголовка: довгий — обрізаний з «…» */
export function queryTitle(q: string): string {
  return q.length > QUERY_TITLE_MAX ? `${q.slice(0, QUERY_TITLE_MAX).trimEnd()}…` : q;
}

/**
 * Артикул для точного збігу: без регістру, пробілів і дефісів —
 * «pm 0001» = «PM-0001» = «pm0001». Порожній — null.
 */
export function normalizeSku(raw: string | null | undefined): string | null {
  const sku = (raw ?? "").toLowerCase().replace(/[\s\-‐‑–—_]+/g, "");
  return sku || null;
}

/** Куди веде артикул: товар і, для фасування, його артикул (?pack=) */
export type SkuTarget = { slug: string; pack: string | null };
/** Нормалізований артикул → товар; простий об'єкт — кеш серіалізує результат у JSON */
export type SkuIndex = Record<string, SkuTarget>;

type SkuSource = { slug?: string | null; sku?: string | null; variants?: { sku?: string | null }[] | null };

/** Індекс артикулів опублікованих товарів: артикул товару й кожного фасування */
export function buildSkuIndex(products: SkuSource[]): SkuIndex {
  const index: SkuIndex = {};
  const add = (sku: string | null | undefined, target: SkuTarget) => {
    const key = normalizeSku(sku);
    // Збіг нормалізованих артикулів (теоретично) — лишається перший
    if (key && !(key in index)) index[key] = target;
  };
  for (const p of products) {
    if (!p.slug) continue;
    add(p.sku, { slug: p.slug, pack: null });
    for (const v of p.variants ?? []) if (v.sku) add(v.sku, { slug: p.slug, pack: v.sku });
  }
  return index;
}

/** Адреса товару для точного артикула з запиту; не артикул — null */
export function skuRedirect(q: string, index: SkuIndex): string | null {
  const key = normalizeSku(q);
  const target = key ? index[key] : undefined;
  if (!target) return null;
  const path = `/product/${encodeURIComponent(target.slug)}`;
  return target.pack ? `${path}?pack=${encodeURIComponent(target.pack)}` : path;
}
