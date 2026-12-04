// Умови відбору для запитів сайту. Окремо від запитів — щоб покрити тестами без БД.

import type { Where } from "payload";

/**
 * Лише опубліковані товари. Local API за замовчуванням ігнорує доступи,
 * тож статус пишемо явно в кожному запиті товарів сайту.
 */
export const PUBLISHED: Where = { status: { equals: "published" } };

/** Хіти продажів на головній: опубліковані й позначені «Хіт» */
export const HOME_HITS_WHERE: Where = { and: [PUBLISHED, { badges: { contains: "hit" } }] };

/**
 * «Схожі товари»: опубліковані з цих категорій, крім поточного, і для тих самих тварин
 * (хоча б однієї з них) — котячий корм не радить корм для папуг. Товар без тварин — без цієї умови.
 */
export function similarProductsWhere(categoryIds: number[], excludeId: number, animalIds: number[]): Where {
  return {
    and: [
      PUBLISHED,
      { category: { in: categoryIds } },
      { id: { not_equals: excludeId } },
      ...(animalIds.length > 0 ? [{ animals: { in: animalIds } }] : []),
    ],
  };
}

/** «Обране»: опубліковані товари з цими id — знятий з публікації чи видалений не повертається */
export function favoritesWhere(ids: number[]): Where {
  return { and: [PUBLISHED, { id: { in: ids } }] };
}

/** Плитки швидких категорій на головній */
export const HOME_CATEGORIES_WHERE: Where = { showOnHome: { equals: true } };
