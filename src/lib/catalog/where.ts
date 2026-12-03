// Фільтри каталогу → where і sort для Payload. Чисті функції: тестуються без БД.

import type { Where } from "payload";

import { PUBLISHED } from "@/lib/queries/filters";

import type { CatalogFilters, CatalogSort } from "./params";
import { buildSearchWhere, normalizeQuery, queryTerms } from "./search";

/** Яку групу фільтра не застосовувати — для лічильників у самій цій групі (фасети) */
export type FacetGroup = "animal" | "brand";

type BuildOptions = {
  /** id категорії й усіх її нащадків; null — увесь каталог */
  categoryIds: number[] | null;
  omit?: FacetGroup;
};

/** Опубліковані товари, що відповідають фільтрам. Статус — завжди, незалежно від фільтрів. */
export function buildProductsWhere(filters: CatalogFilters, { categoryIds, omit }: BuildOptions): Where {
  const and: Where[] = [PUBLISHED];

  if (categoryIds) and.push({ category: { in: categoryIds } });
  // Пошук — не фасет: лічильники брендів і тварин рахуються лише серед знайденого
  const q = normalizeQuery(filters.q);
  const search = q ? buildSearchWhere(queryTerms(q)) : null;
  if (search) and.push(search);
  if (omit !== "animal" && filters.animals.length > 0) and.push({ "animals.slug": { in: filters.animals } });
  if (omit !== "brand" && filters.brands.length > 0) and.push({ "brand.slug": { in: filters.brands } });
  if (filters.unit) and.push({ unit: { equals: filters.unit } });
  // Ціна — за мінімальною ціною товару (з урахуванням фасувань), у копійках
  if (filters.priceFrom !== null) and.push({ minPriceKopiyky: { greater_than_equal: filters.priceFrom } });
  if (filters.priceTo !== null) and.push({ minPriceKopiyky: { less_than_equal: filters.priceTo } });
  if (filters.inStock) and.push({ inStock: { equals: true } });
  // «Акції» — бейдж акції або просто знижка (стара ціна більша за поточну), щоб закреслена ціна
  // на картці завжди означала, що товар є в «Акціях»
  if (filters.badge === "promo") and.push({ or: [{ badges: { contains: "promo" } }, { hasDiscount: { equals: true } }] });
  else if (filters.badge) and.push({ badges: { contains: filters.badge } });

  return { and };
}

/** Сортування; id наприкінці — сталий порядок між сторінками пагінації */
export function catalogSort(sort: CatalogSort): string[] {
  switch (sort) {
    case "price_asc":
      return ["minPriceKopiyky", "id"];
    case "price_desc":
      return ["-minPriceKopiyky", "id"];
    case "new":
      return ["-createdAt", "id"];
    case "popular":
      return ["-sortWeight", "-updatedAt", "id"];
  }
}
