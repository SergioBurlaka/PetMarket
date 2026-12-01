// Спільне для сторінок каталогу: /catalog, /catalog/[...slug], /[animal].

import { notFound } from "next/navigation";

import { type CatalogFilters, parseCatalogParams, type RawSearchParams } from "@/lib/catalog/params";
import { type CatalogData, getAnimalOptions, getBrandOptions } from "@/lib/queries/catalog";

export type SearchParamsProp = { searchParams: Promise<RawSearchParams> };

/**
 * Фільтри з URL; невідомі тварини й бренди ігноруються.
 * lockAnimal — сторінка тварини: тварину задає шлях, параметр animal не читається.
 */
export async function readFilters(searchParams: Promise<RawSearchParams>, { lockAnimal = false } = {}): Promise<CatalogFilters> {
  const [params, animals, brands] = await Promise.all([searchParams, getAnimalOptions(), getBrandOptions()]);
  return parseCatalogParams(params, {
    animals: lockAnimal ? [] : animals.map((a) => a.slug),
    brands: brands.map((b) => b.slug),
  });
}

/**
 * ?page поза межами → 404. Але не для першої сторінки: page=1 з нульовим результатом —
 * це порожній стан «За цими фільтрами товарів немає» (page ≤ 0 чи не число вже стали 1).
 */
export function assertPageExists(filters: CatalogFilters, data: CatalogData): void {
  if (filters.page > 1 && filters.page > data.totalPages) notFound();
}
