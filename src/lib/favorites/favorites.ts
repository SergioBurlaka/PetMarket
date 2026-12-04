// Обране: список id товарів у браузері. Чиста логіка — хук у ./store.ts.
// Порядок у сховищі — від найстарішого до найновішого (нове дописується в кінець);
// сторінка «Обране» показує навпаки — найновіші першими.

/** Більше не зберігаємо: обране — не каталог, а захищає localStorage від розростання */
export const MAX_FAVORITES = 200;

/** Лічильник на серці в шапці показує не більше двох цифр */
const BADGE_MAX = 99;

/** Список зі сховища: лише непорожні рядки, без дублікатів; пошкоджений JSON — порожньо */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return [...new Set(data.filter((id): id is string => typeof id === "string" && id.length > 0))].slice(-MAX_FAVORITES);
  } catch {
    return [];
  }
}

/** Додати або прибрати; нове — у кінець, найстаріше випадає понад MAX_FAVORITES */
export function toggleFavorite(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-MAX_FAVORITES);
}

/**
 * «Повернути» після прибирання: товар стає на те саме місце (index у порядку сховища).
 * Уже є в списку (повернули в іншій вкладці) — без змін; index поза межами — у кінець.
 */
export function insertFavoriteAt(ids: string[], id: string, index: number): string[] {
  if (ids.includes(id)) return ids;
  const at = Math.min(Math.max(index, 0), ids.length);
  return [...ids.slice(0, at), id, ...ids.slice(at)].slice(-MAX_FAVORITES);
}

/**
 * Звірка обраного з тим, що знайшов сервер: keep — ті, що ще продаються, найновіші першими;
 * removed — видалені чи зняті з публікації (їх прибираємо зі сховища й кажемо про це покупцю).
 */
export function reconcileFavorites(ids: string[], foundIds: Iterable<string>): { keep: string[]; removed: string[] } {
  const found = new Set(foundIds);
  const newestFirst = [...ids].reverse();
  return {
    keep: newestFirst.filter((id) => found.has(id)),
    removed: newestFirst.filter((id) => !found.has(id)),
  };
}

/** Текст лічильника в шапці: 0 — лічильника нема (null), понад 99 — «99+» */
export function favoritesBadge(count: number): string | null {
  if (count <= 0) return null;
  return count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
}

/** id товару в Postgres — integer: більше число запит `id in (…)` не прийме взагалі */
const MAX_PRODUCT_ID = 2_147_483_647;

const isProductId = (id: unknown): id is string =>
  typeof id === "string" && /^[1-9]\d{0,9}$/.test(id) && Number(id) <= MAX_PRODUCT_ID;

/**
 * Вхід server action getFavoriteCards (приходить із браузера — будь-що): масив id товарів.
 * Не масив — null; не id (не число, 0, поза integer) і дублікати відкидаються;
 * понад MAX_FAVORITES — лише останні (найновіші). Відкинуті id сторінка вважає зниклими.
 */
export function parseFavoriteIds(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  return [...new Set(input.filter(isProductId))].slice(-MAX_FAVORITES);
}
