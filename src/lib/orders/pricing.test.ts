import { describe, expect, it } from "vitest";

import type { SkuOffer } from "./offers";
import { priceOrder } from "./pricing";

const offer = (o: Partial<SkuOffer> & Pick<SkuOffer, "sku">): SkuOffer => ({
  productId: "1",
  slug: "p",
  title: "Товар",
  brand: null,
  packLabel: null,
  image: null,
  categoryId: null,
  unit: "piece",
  priceKopiyky: 10000,
  stockQuantity: 10,
  minGrams: 100,
  stepGrams: 10,
  ...o,
});

const offers = new Map(
  [
    offer({ sku: "BOWL", priceKopiyky: 25000, stockQuantity: 3 }),
    offer({ sku: "LOOSE", unit: "kg", priceKopiyky: 21900, stockQuantity: 400 }),
  ].map((o) => [o.sku, o]),
);

describe("priceOrder", () => {
  it("поштучно — ціна × кількість, на вагу — за грамами з округленням до копійки", () => {
    const result = priceOrder(
      [
        { sku: "BOWL", amount: 2, seenPriceKopiyky: 25000 },
        { sku: "LOOSE", amount: 350, seenPriceKopiyky: 21900 },
      ],
      offers,
    );
    expect(result.changes).toEqual([]);
    expect(result.lines.map((l) => l.totalKopiyky)).toEqual([50000, 7665]);
    expect(result.totalKopiyky).toBe(57665);
  });

  it("сума рахується з бази: ціна з браузера лише для порівняння", () => {
    const result = priceOrder([{ sku: "BOWL", amount: 1, seenPriceKopiyky: 1 }], offers);
    expect(result.totalKopiyky).toBe(25000);
    expect(result.changes).toEqual([{ sku: "BOWL", change: "price", oldPriceKopiyky: 1, newPriceKopiyky: 25000 }]);
  });

  it("невідомий артикул — unavailable і не в сумі", () => {
    const result = priceOrder(
      [
        { sku: "GONE", amount: 1, seenPriceKopiyky: 5000 },
        { sku: "BOWL", amount: 1, seenPriceKopiyky: 25000 },
      ],
      offers,
    );
    expect(result.changes).toEqual([{ sku: "GONE", change: "unavailable" }]);
    expect(result.totalKopiyky).toBe(25000);
  });

  it("межі: більше 99 шт і вага не за кроком чи менша за мінімум — виправлене значення", () => {
    const result = priceOrder(
      [
        { sku: "BOWL", amount: 150, seenPriceKopiyky: 25000 },
        { sku: "LOOSE", amount: 355, seenPriceKopiyky: 21900 },
      ],
      offers,
    );
    const rules = { minGrams: 100, stepGrams: 10 };
    expect(result.changes).toEqual([
      { sku: "BOWL", change: "amount", amount: 99, ...rules },
      { sku: "LOOSE", change: "amount", amount: 360, ...rules },
    ]);
    expect(priceOrder([{ sku: "LOOSE", amount: 50, seenPriceKopiyky: 21900 }], offers).changes).toEqual([
      { sku: "LOOSE", change: "amount", amount: 100, ...rules },
    ]);
    expect(priceOrder([{ sku: "LOOSE", amount: 20_000, seenPriceKopiyky: 21900 }], offers).changes).toEqual([
      { sku: "LOOSE", change: "amount", amount: 10_000, ...rules },
    ]);
  });

  it("preorder — коли залишку не вистачає на замовлене (штуки чи грами)", () => {
    const result = priceOrder(
      [
        { sku: "BOWL", amount: 4, seenPriceKopiyky: 25000 },
        { sku: "LOOSE", amount: 400, seenPriceKopiyky: 21900 },
      ],
      offers,
    );
    expect(result.lines.map((l) => l.preorder)).toEqual([true, false]);
    expect(result.changes).toEqual([]);
  });
});
