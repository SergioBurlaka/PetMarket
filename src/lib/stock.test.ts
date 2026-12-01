import { describe, expect, it } from "vitest";

import { computeStockChanges } from "./stock";

describe("computeStockChanges", () => {
  it("без змін залишку — порожньо", () => {
    expect(computeStockChanges({ stockQuantity: 5 }, { stockQuantity: 5 })).toEqual([]);
  });

  it("зміна залишку товару: дельта і нове значення", () => {
    expect(computeStockChanges({ stockQuantity: 5 }, { stockQuantity: 2 })).toEqual([
      { variantSku: null, delta: -3, quantityAfter: 2 },
    ]);
    expect(computeStockChanges({ stockQuantity: null }, { stockQuantity: 10 })).toEqual([
      { variantSku: null, delta: 10, quantityAfter: 10 },
    ]);
  });

  it("зміна залишку фасування — з його артикулом", () => {
    const previous = { stockQuantity: 0, variants: [{ id: "a", sku: "CAT-400", stockQuantity: 4 }, { id: "b", sku: "CAT-2000", stockQuantity: 1 }] };
    const next = { stockQuantity: 0, variants: [{ id: "a", sku: "CAT-400", stockQuantity: 4 }, { id: "b", sku: "CAT-2000", stockQuantity: 6 }] };
    expect(computeStockChanges(previous, next)).toEqual([{ variantSku: "CAT-2000", delta: 5, quantityAfter: 6 }]);
  });

  it("зіставляє фасування за id: зміна артикула без зміни залишку — не рух", () => {
    const previous = { variants: [{ id: "a", sku: "OLD", stockQuantity: 3 }] };
    const next = { variants: [{ id: "a", sku: "NEW", stockQuantity: 3 }] };
    expect(computeStockChanges(previous, next)).toEqual([]);
  });

  it("додане фасування з залишком — надходження, видалене — списання до нуля", () => {
    const previous = { variants: [{ id: "a", sku: "A", stockQuantity: 3 }] };
    const next = { variants: [{ id: "b", sku: "B", stockQuantity: 9 }] };
    expect(computeStockChanges(previous, next)).toEqual([
      { variantSku: "B", delta: 9, quantityAfter: 9 },
      { variantSku: "A", delta: -3, quantityAfter: 0 },
    ]);
  });

  it("додане чи видалене фасування з нульовим залишком — не рух", () => {
    const previous = { variants: [{ id: "a", sku: "A", stockQuantity: 0 }] };
    const next = { variants: [{ id: "b", sku: "B", stockQuantity: 0 }] };
    expect(computeStockChanges(previous, next)).toEqual([]);
  });
});
