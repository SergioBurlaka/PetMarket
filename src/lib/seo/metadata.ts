// Спільні метадані Open Graph. Next зливає метадані неглибоко: openGraph сторінки повністю замінює
// успадкований від layout — разом із siteName, locale і картинкою. Тому кожна сторінка будує свій
// openGraph через pageOpenGraph, а не пише об'єкт руками.

import type { Metadata } from "next";

import { SHOP_NAME } from "./structuredData";

/** title і description сайту за замовчуванням (layout) — вони ж у головної */
export const SITE_TITLE = "My Pets Shop — зоомагазин у Запоріжжі";
export const SITE_DESCRIPTION =
  "Корми, смаколики, одяг і аксесуари для собак, котів, папуг, гризунів і рибок. Самовивіз з 3 магазинів у Запоріжжі та доставка Новою Поштою.";

/** Загальна картинка сайту — src/app/opengraph-image.tsx */
export const DEFAULT_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_TITLE };

type OgImage = { url: string; width?: number; height?: number; alt?: string };

type OpenGraph = NonNullable<Metadata["openGraph"]>;

export const SITE_OPEN_GRAPH = { siteName: SHOP_NAME, locale: "uk_UA", type: "website" } as const;

/**
 * openGraph сторінки: спільні поля + свої title/description/url. Без власного фото (товар без фото,
 * категорія, текстова сторінка) — загальна картинка сайту.
 */
export function pageOpenGraph(page: { title?: string; description?: string; url?: string; image?: OgImage | null }): OpenGraph {
  return {
    ...SITE_OPEN_GRAPH,
    ...(page.title ? { title: page.title } : {}),
    ...(page.description ? { description: page.description } : {}),
    ...(page.url ? { url: page.url } : {}),
    images: [page.image ?? DEFAULT_OG_IMAGE],
  };
}

/** Велика картка в X/Twitter і месенджерах, що читають twitter:* */
export const SITE_TWITTER: Metadata["twitter"] = { card: "summary_large_image" };
