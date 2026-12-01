import { describe, expect, it } from "vitest";

import { EMPTY_FILTERS } from "./params";
import { catalogSeo } from "./seo";

describe("catalogSeo", () => {
  it("без фільтрів — індексується, canonical = шлях категорії", () => {
    expect(catalogSeo({ name: "Корм", basePath: "/catalog/food", filters: EMPTY_FILTERS })).toEqual({
      title: "Корм — купити в Запоріжжі | My Pets Shop",
      description: "Корм у зоомагазині My Pets Shop: самовивіз з 3 магазинів у Запоріжжі або доставка Новою Поштою по Україні.",
      canonical: "/catalog/food",
      index: true,
    });
  });

  it("сторінка N > 1 — у canonical, але це не фільтр", () => {
    const seo = catalogSeo({ name: "Корм", basePath: "/catalog/food", filters: { ...EMPTY_FILTERS, page: 3 } });
    expect(seo.canonical).toBe("/catalog/food?page=3");
    expect(seo.index).toBe(true);
  });

  it("будь-який фільтр чи сортування — noindex, canonical без них", () => {
    const variants = [
      { brands: ["miau"] },
      { animals: ["cat"] },
      { unit: "kg" as const },
      { priceFrom: 100 },
      { priceTo: 100 },
      { inStock: true },
      { badge: "promo" as const },
      { sort: "price_asc" as const },
    ];
    for (const patch of variants) {
      const seo = catalogSeo({ name: "Корм", basePath: "/catalog/food", filters: { ...EMPTY_FILTERS, ...patch, page: 2 } });
      expect(seo.index).toBe(false);
      expect(seo.canonical).toBe("/catalog/food?page=2");
    }
  });
});
