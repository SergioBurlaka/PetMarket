import { describe, expect, it } from "vitest";

import { activeFilterCount, EMPTY_FILTERS, hasActiveFilters, parseCatalogParams, toSearchParams } from "./params";

const known = { animals: ["dog", "cat"], brands: ["optimeal", "miau"] };

describe("parseCatalogParams", () => {
  it("порожні параметри — фільтри за замовчуванням", () => {
    expect(parseCatalogParams({}, known)).toEqual(EMPTY_FILTERS);
  });

  it("читає всі фільтри; ціна з гривень у копійки", () => {
    expect(
      parseCatalogParams(
        { animal: "cat", brand: ["optimeal", "miau"], unit: "kg", price_from: "40", price_to: "129,5", in_stock: "1", badge: "promo", sort: "price_desc", page: "3" },
        known,
      ),
    ).toEqual({
      q: null,
      animals: ["cat"],
      brands: ["optimeal", "miau"],
      unit: "kg",
      priceFrom: 4000,
      priceTo: 12950,
      inStock: true,
      badge: "promo",
      sort: "price_desc",
      page: 3,
    });
  });

  it("невідомі значення ігноруються, дублікати прибираються", () => {
    const f = parseCatalogParams({ animal: ["cat", "unicorn", "cat"], brand: "nope", unit: "litre", sort: "random", badge: "sale" }, known);
    expect(f.animals).toEqual(["cat"]);
    expect(f.brands).toEqual([]);
    expect(f.unit).toBeNull();
    expect(f.sort).toBe("popular");
    expect(f.badge).toBeNull();
  });

  it("список через кому теж працює", () => {
    expect(parseCatalogParams({ brand: "optimeal,miau" }, known).brands).toEqual(["optimeal", "miau"]);
  });

  it("ціна: від'ємна чи не число — без фільтра; переплутані межі міняються місцями", () => {
    const bad = parseCatalogParams({ price_from: "-5", price_to: "abc" }, known);
    expect([bad.priceFrom, bad.priceTo]).toEqual([null, null]);
    const swapped = parseCatalogParams({ price_from: "500", price_to: "100" }, known);
    expect([swapped.priceFrom, swapped.priceTo]).toEqual([10000, 50000]);
    expect(parseCatalogParams({ price_from: "0" }, known).priceFrom).toBe(0);
  });

  it("сторінка: 0, від'ємна, дробова чи не число — перша (не 404)", () => {
    for (const page of ["0", "-2", "1.5", "abc", ""]) {
      expect(parseCatalogParams({ page }, known).page).toBe(1);
    }
  });

  it("?q читається лише на пошуку (withQuery), без зайвих пробілів", () => {
    expect(parseCatalogParams({ q: "корм" }, known).q).toBeNull();
    expect(parseCatalogParams({ q: "  Корм   для котів " }, known, { withQuery: true }).q).toBe("Корм для котів");
    expect(parseCatalogParams({ q: "   " }, known, { withQuery: true }).q).toBeNull();
    expect(parseCatalogParams({ q: ["перший", "другий"] }, known, { withQuery: true }).q).toBe("перший");
  });
});

describe("toSearchParams", () => {
  it("значення за замовчуванням не пишуться", () => {
    expect(toSearchParams(EMPTY_FILTERS)).toBe("");
  });

  it("сталий порядок і зворотне читання дає ті самі фільтри", () => {
    const filters = parseCatalogParams(
      { page: "2", sort: "new", in_stock: "1", price_to: "129.5", brand: ["miau", "optimeal"], animal: "dog" },
      known,
    );
    const qs = toSearchParams(filters);
    expect(qs).toBe("animal=dog&brand=miau&brand=optimeal&price_to=129.5&in_stock=1&sort=new&page=2");
    expect(parseCatalogParams(Object.fromEntries(groupParams(qs)), known)).toEqual(filters);
  });
});

describe("toSearchParams з пошуком", () => {
  it("запит — першим і зберігається разом із фільтрами, сортуванням і сторінкою", () => {
    const filters = parseCatalogParams({ q: "корм котів", brand: "miau", sort: "price_asc", page: "3" }, known, { withQuery: true });
    const qs = toSearchParams(filters);
    expect(qs).toBe("q=%D0%BA%D0%BE%D1%80%D0%BC+%D0%BA%D0%BE%D1%82%D1%96%D0%B2&brand=miau&sort=price_asc&page=3");
    expect(parseCatalogParams(Object.fromEntries(groupParams(qs)), known, { withQuery: true })).toEqual(filters);
  });

  it("запит лишається, коли фільтри скинуто чи змінено сторінку", () => {
    expect(toSearchParams({ ...EMPTY_FILTERS, q: "корм" })).toBe("q=%D0%BA%D0%BE%D1%80%D0%BC");
    expect(toSearchParams({ ...EMPTY_FILTERS, q: "pm", page: 2 })).toBe("q=pm&page=2");
  });
});

describe("activeFilterCount / hasActiveFilters", () => {
  it("запит, сортування й сторінка — не фільтри; ціна від–до — один фільтр", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, q: "корм", sort: "new", page: 4 })).toBe(false);
    const f = { ...EMPTY_FILTERS, brands: ["miau", "optimeal"], priceFrom: 100, priceTo: 200, inStock: true };
    expect(hasActiveFilters(f)).toBe(true);
    expect(activeFilterCount(f)).toBe(4);
  });
});

/** URLSearchParams → об'єкт як у Next searchParams (повторні ключі — масив) */
function groupParams(qs: string): [string, string | string[]][] {
  const map = new Map<string, string[]>();
  for (const [k, v] of new URLSearchParams(qs)) map.set(k, [...(map.get(k) ?? []), v]);
  return [...map].map(([k, v]) => [k, v.length === 1 ? v[0] : v]);
}
