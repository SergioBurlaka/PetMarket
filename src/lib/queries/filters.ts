// Умови відбору для запитів сайту. Окремо від запитів — щоб покрити тестами без БД.

import type { Where } from "payload";

/**
 * Лише опубліковані товари. Local API за замовчуванням ігнорує доступи,
 * тож статус пишемо явно в кожному запиті товарів сайту.
 */
export const PUBLISHED: Where = { status: { equals: "published" } };

/** Хіти продажів на головній: опубліковані й позначені «Хіт» */
export const HOME_HITS_WHERE: Where = { and: [PUBLISHED, { badges: { contains: "hit" } }] };

/** Плитки швидких категорій на головній */
export const HOME_CATEGORIES_WHERE: Where = { showOnHome: { equals: true } };
