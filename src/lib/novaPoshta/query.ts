// Пошуковий запит до НП: що відправити в API і за яким ключем кешувати.
// Дві нормалізації, бо НП чутлива до літер: «киів» не знаходить Київ, а латинську «i» відкидає як
// «invalid characters». Тож у НП іде м'яко очищений текст, а ключ кешу — жорсткіший:
// варіанти одного запиту («Київ», « київ », «КИЇВ», «киів») ділять один запис і не множать кеш.

/** Найдовший запит до НП (довші — помилка валідації в проксі) */
export const NP_QUERY_MAX = 50;
/** З якої довжини шукати місто */
export const NP_CITY_QUERY_MIN = 2;

// Лапки всіх видів — шум («Запоріжжя» з копіпасту)
const QUOTES = /["«»„“”]/g;
// Варіанти апострофа зводимо до одного: «Кам’янське», «Кам'янське», «Камʼянське»
const APOSTROPHES = /[’ʼ`´‘]/g;
// Лишаємо літери, цифри, пробіл, апостроф, дефіс, крапку, кому й № — решта не потрібна для пошуку
const NOISE = /[^\p{L}\p{N}\s'.,№-]/gu;

/** Ref НП — GUID у вигляді 8-4-4-4-12 (варіант не перевіряємо: у НП є GUID-и не за RFC) */
export const NP_REF_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Латинські двійники кириличних літер (після toLowerCase): «Запорiжжя» з латинською i, «KИЇВ» з латинською K */
const LATIN_LOOKALIKES: Record<string, string> = {
  a: "а", b: "в", c: "с", e: "е", h: "н", i: "і", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у",
};

/** Текст для НП: нижній регістр, без лапок і шуму, один пробіл між словами, латинські двійники → кирилиця */
export function npQuery(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(QUOTES, " ")
    .replace(APOSTROPHES, "'")
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NP_QUERY_MAX)
    .trim();
  // Латиницю міняємо лише в словах, де є кирилиця («запорiжжя»), — назви на кшталт «ATB» не чіпаємо
  return cleaned.replace(/\S+/g, (word) =>
    /\p{Script=Cyrillic}/u.test(word) ? word.replace(/[a-z]/g, (ch) => LATIN_LOOKALIKES[ch] ?? ch) : word,
  );
}

/** Ключ кешу: як npQuery, плюс і/ї → і, є → е, ґ → г, без апострофів і розділових знаків */
export function npCacheKey(raw: string): string {
  return npQuery(raw)
    .replace(/ї/g, "і")
    .replace(/є/g, "е")
    .replace(/ґ/g, "г")
    .replace(/['.,]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
