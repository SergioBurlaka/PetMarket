import { describe, expect, it } from "vitest";

import { buildCategoryTree } from "../catalog/categoryTree";
import { offersFromProducts, type OfferSource, quoteLines } from "./offers";

const piece: OfferSource = {
  id: 1,
  title: "Миска керамічна",
  slug: "bowl",
  sku: "PM-0010",
  unit: "piece",
  priceKopiyky: 25000,
  stockQuantity: 3,
  brand: { name: "Trixie" },
  images: [{ sizes: { thumbnail: { url: "/t.webp" }, card: { url: "/c.webp" } } }],
};

const packs: OfferSource = {
  id: 2,
  title: "Сухий корм для котів",
  slug: "cat-food",
  sku: "PM-0001",
  unit: "piece",
  priceKopiyky: 0,
  stockQuantity: 0,
  variants: [
    { sku: "PM-0001-2", label: "2 кг", priceKopiyky: 68900, stockQuantity: 5 },
    { sku: "PM-0001-10", label: "10 кг", priceKopiyky: 289000, stockQuantity: 0 },
  ],
  brand: 7,
  images: [],
};

const weight: OfferSource = {
  id: 3,
  title: "Корм на вагу",
  slug: "loose",
  sku: "PM-0005",
  unit: "kg",
  priceKopiyky: 21900,
  stockQuantity: 50,
  minGrams: null,
  stepGrams: null,
};

describe("offersFromProducts", () => {
  it("фасування — окремі артикули, артикул самого товару не продається", () => {
    const offers = offersFromProducts([packs]);
    expect([...offers.keys()]).toEqual(["PM-0001-2", "PM-0001-10"]);
    expect(offers.get("PM-0001-2")).toMatchObject({ productId: "2", packLabel: "2 кг", unit: "piece", priceKopiyky: 68900, brand: null });
  });

  it("поштучний товар: бренд і мініатюра", () => {
    expect(offersFromProducts([piece]).get("PM-0010")).toMatchObject({ brand: "Trixie", image: "/t.webp", packLabel: null });
  });

  it("на вагу: типові мінімум і крок", () => {
    expect(offersFromProducts([weight]).get("PM-0005")).toMatchObject({ unit: "kg", minGrams: 50, stepGrams: 10 });
  });
});

describe("quoteLines", () => {
  const offers = offersFromProducts([piece, packs, weight]);
  const tree = buildCategoryTree([
    { id: 1, name: "Корм", slug: "food", parent: null, order: 0, icon: "bowl" },
    { id: 2, name: "Сухий", slug: "dry", parent: 1, order: 0 },
  ]);

  it("актуальна ціна й наявність; залишок не віддається", () => {
    const [bowl, tenKg] = quoteLines(["PM-0010", "PM-0001-10"], offers, tree);
    expect(bowl).toMatchObject({ status: "ok", priceKopiyky: 25000, inStock: true });
    expect(bowl).not.toHaveProperty("stockQuantity");
    expect(tenKg).toMatchObject({ status: "ok", inStock: false });
  });

  it("іконка заглушки фото — категорії першого рівня (і для фасувань), без категорії — лапка", () => {
    const withCategory = offersFromProducts([{ ...packs, category: { id: 2 } }, { ...piece, category: 1 }]);
    const [pack, bowl] = quoteLines(["PM-0001-10", "PM-0010"], withCategory, tree);
    expect(pack).toMatchObject({ placeholderIcon: "bowl" });
    expect(bowl).toMatchObject({ placeholderIcon: "bowl" });
    expect(quoteLines(["PM-0010"], offers, tree)[0]).toMatchObject({ placeholderIcon: "paw" });
  });

  it("на вагу в наявності, якщо вистачає на мінімум", () => {
    // Мінімум за замовчуванням — 50 г
    const low = offersFromProducts([{ ...weight, stockQuantity: 49 }]);
    expect(quoteLines(["PM-0005"], low, tree)[0]).toMatchObject({ inStock: false });
    const enough = offersFromProducts([{ ...weight, stockQuantity: 50 }]);
    expect(quoteLines(["PM-0005"], enough, tree)[0]).toMatchObject({ inStock: true });
  });

  it("невідомий артикул — unavailable", () => {
    expect(quoteLines(["NOPE"], offers, tree)).toEqual([{ sku: "NOPE", status: "unavailable" }]);
  });
});
