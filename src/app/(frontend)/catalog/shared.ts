// Спільне для сторінок каталогу: /catalog, /catalog/[...slug], /[animal].

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { type CatalogFilters, parseCatalogParams, type RawSearchParams } from "@/lib/catalog/params";
import { catalogSeo } from "@/lib/catalog/seo";
import { type CatalogData, getAnimalOptions, getBrandOptions } from "@/lib/queries/catalog";
import { pageRobots } from "@/lib/seo/indexing";
import { pageOpenGraph } from "@/lib/seo/metadata";

export type SearchParamsProp = { searchParams: Promise<RawSearchParams> };

/**
 * Фільтри з URL; невідомі тварини й бренди ігноруються.
 * lockAnimal — сторінка тварини: тварину задає шлях, параметр animal не читається.
 * withQuery — сторінка пошуку: читається ще й ?q.
 */
export async function readFilters(
  searchParams: Promise<RawSearchParams>,
  { lockAnimal = false, withQuery = false } = {},
): Promise<CatalogFilters> {
  const [params, animals, brands] = await Promise.all([searchParams, getAnimalOptions(), getBrandOptions()]);
  return parseCatalogParams(params, {
    animals: lockAnimal ? [] : animals.map((a) => a.slug),
    brands: brands.map((b) => b.slug),
  }, { withQuery });
}

/**
 * ?page поза межами → 404. Але не для першої сторінки: page=1 з нульовим результатом —
 * це порожній стан «За цими фільтрами товарів немає» (page ≤ 0 чи не число вже стали 1).
 */
export function assertPageExists(filters: CatalogFilters, data: CatalogData): void {
  if (filters.page > 1 && filters.page > data.totalPages) notFound();
}

/** Метадані сторінки каталогу: title, description, canonical; з фільтрами — noindex, follow */
export function catalogMetadata(input: { name: string; basePath: string; filters: CatalogFilters }): Metadata {
  const seo = catalogSeo(input);
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonical },
    openGraph: pageOpenGraph({ title: seo.title, description: seo.description, url: seo.canonical }),
    ...(seo.index ? {} : { robots: pageRobots({ index: false, follow: true }) }),
  };
}
