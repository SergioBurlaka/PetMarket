// Обране: список id товарів у браузері. Чиста логіка — хук у ./store.ts.

/** Більше не зберігаємо: обране — не каталог, а захищає localStorage від розростання */
export const MAX_FAVORITES = 200;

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
