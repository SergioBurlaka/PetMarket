// Sitemap: які адреси сайту бачать пошуковики. Чиста функція від даних — тестується без БД.
// Лише сторінки, які варто індексувати: без пошуку, кошика, оформлення, фільтрів і ?page.

import type { MetadataRoute } from "next";

import { type CategoryTree, categoryHref, childrenOf } from "@/lib/catalog/categoryTree";
import { isPageSlug } from "@/lib/pages";

export type SitemapProduct = {
  slug: string;
  status: string;
  updatedAt: string;
  categoryId: number | null;
  animalIds: string[];
  /** Перше фото товару (шлях чи повна адреса), без фото — null */
  image: string | null;
};

export type SitemapPage = { slug: string; updatedAt: string };

export type SitemapInput = {
  products: SitemapProduct[];
  tree: CategoryTree;
  animals: { id: string; slug: string }[];
  pages: SitemapPage[];
};

/** Найновіша дата зі списку ISO-рядків; порожньо — undefined (lastModified тоді не пишеться) */
function newest(dates: string[]): Date | undefined {
  const times = dates.map((d) => Date.parse(d)).filter((t) => !Number.isNaN(t));
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

const toAbsolute = (url: string, absolute: (path: string) => string): string => (/^https?:\/\//.test(url) ? url : absolute(url));

export function buildSitemap({ products, tree, animals, pages }: SitemapInput, absolute: (path: string) => string): MetadataRoute.Sitemap {
  // Подвійний захист: запит уже бере лише опубліковане
  const published = products.filter((p) => p.status === "published");
  const entries: MetadataRoute.Sitemap = [];
  const add = (path: string, dates: string[], images?: string[]) => {
    const lastModified = newest(dates);
    entries.push({ url: absolute(path), ...(lastModified ? { lastModified } : {}), ...(images?.length ? { images } : {}) });
  };

  const allDates = published.map((p) => p.updatedAt);
  add("/", allDates);
  add("/catalog", allDates);

  // Категорія показує товари свої й усіх нащадків — у sitemap, лише якщо там є хоч один товар
  const datesByCategory = new Map<number, string[]>();
  for (const p of published) {
    if (p.categoryId !== null) datesByCategory.set(p.categoryId, [...(datesByCategory.get(p.categoryId) ?? []), p.updatedAt]);
  }
  const subtreeDates = (id: number): string[] => [
    ...(datesByCategory.get(id) ?? []),
    ...childrenOf(tree, id).flatMap((child) => subtreeDates(child.id)),
  ];
  // Обхід у порядку дерева: батько в sitemap іде перед своїми підкатегоріями
  const visit = (parent: number | null): void => {
    for (const category of childrenOf(tree, parent)) {
      const dates = subtreeDates(category.id);
      if (dates.length > 0) add(categoryHref(tree, category.id), dates);
      visit(category.id);
    }
  };
  visit(null);

  // Тварина без жодного товару — порожня сторінка, пошуковику не потрібна
  for (const animal of animals) {
    const dates = published.filter((p) => p.animalIds.includes(animal.id)).map((p) => p.updatedAt);
    if (dates.length > 0) add(`/${animal.slug}`, dates);
  }

  // Канонічна адреса товару — без ?pack: усі фасування на одній сторінці
  for (const p of published) add(`/product/${p.slug}`, [p.updatedAt], p.image ? [toAbsolute(p.image, absolute)] : undefined);

  for (const page of pages) if (isPageSlug(page.slug)) add(`/${page.slug}`, [page.updatedAt]);

  return entries;
}
