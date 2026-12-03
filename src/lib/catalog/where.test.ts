import { describe, expect, it } from "vitest";

import { PUBLISHED } from "@/lib/queries/filters";

import { EMPTY_FILTERS } from "./params";
import { buildSearchWhere } from "./search";
import { buildProductsWhere, catalogSort } from "./where";

describe("buildProductsWhere", () => {
  it("завжди лише опубліковані — навіть без фільтрів і категорії", () => {
    expect(buildProductsWhere(EMPTY_FILTERS, { categoryIds: null })).toEqual({ and: [PUBLISHED] });
  });

  it("усі фільтри разом", () => {
    const where = buildProductsWhere(
      { ...EMPTY_FILTERS, animals: ["cat"], brands: ["miau"], unit: "kg", priceFrom: 4000, priceTo: 20000, inStock: true, badge: "promo" },
      { categoryIds: [1, 5, 6] },
    );
    expect(where).toEqual({
      and: [
        PUBLISHED,
        { category: { in: [1, 5, 6] } },
        { "animals.slug": { in: ["cat"] } },
        { "brand.slug": { in: ["miau"] } },
        { unit: { equals: "kg" } },
        { minPriceKopiyky: { greater_than_equal: 4000 } },
        { minPriceKopiyky: { less_than_equal: 20000 } },
        { inStock: { equals: true } },
        { or: [{ badges: { contains: "promo" } }, { hasDiscount: { equals: true } }] },
      ],
    });
  });

  it("«Новинки» й «Хіти» — лише за бейджем", () => {
    expect(buildProductsWhere({ ...EMPTY_FILTERS, badge: "new" }, { categoryIds: null }).and).toContainEqual({ badges: { contains: "new" } });
  });

  it("для лічильників групи її власний фільтр не застосовується, решта — так", () => {
    const filters = { ...EMPTY_FILTERS, animals: ["cat"], brands: ["miau"] };
    expect(buildProductsWhere(filters, { categoryIds: null, omit: "brand" })).toEqual({
      and: [PUBLISHED, { "animals.slug": { in: ["cat"] } }],
    });
    expect(buildProductsWhere(filters, { categoryIds: null, omit: "animal" })).toEqual({
      and: [PUBLISHED, { "brand.slug": { in: ["miau"] } }],
    });
  });

  it("пошук: умова слів після категорії, лічильники груп теж лише серед знайденого", () => {
    const filters = { ...EMPTY_FILTERS, q: "Корм  котів", brands: ["miau"] };
    const search = buildSearchWhere(["корм", "котів"]);
    expect(buildProductsWhere(filters, { categoryIds: [3] })).toEqual({
      and: [PUBLISHED, { category: { in: [3] } }, search, { "brand.slug": { in: ["miau"] } }],
    });
    expect(buildProductsWhere(filters, { categoryIds: null, omit: "brand" })).toEqual({ and: [PUBLISHED, search] });
  });

  it("запит без змісту для пошуку («%») — без умови пошуку", () => {
    expect(buildProductsWhere({ ...EMPTY_FILTERS, q: "%" }, { categoryIds: null })).toEqual({ and: [PUBLISHED] });
  });

  it("опублікованість не можна прибрати жодною комбінацією", () => {
    for (const omit of [undefined, "animal", "brand"] as const) {
      expect(buildProductsWhere({ ...EMPTY_FILTERS, q: "корм", inStock: true }, { categoryIds: [2], omit }).and?.[0]).toEqual(PUBLISHED);
    }
  });
});

describe("catalogSort", () => {
  it("популярні — хіти вище, потім свіжіші; ціна — за мінімальною ціною; сталий хвіст id", () => {
    expect(catalogSort("popular")).toEqual(["-sortWeight", "-updatedAt", "id"]);
    expect(catalogSort("price_asc")).toEqual(["minPriceKopiyky", "id"]);
    expect(catalogSort("price_desc")).toEqual(["-minPriceKopiyky", "id"]);
    expect(catalogSort("new")).toEqual(["-createdAt", "id"]);
  });
});
