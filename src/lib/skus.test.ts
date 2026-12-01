import { describe, expect, it } from "vitest";

import { collectSkus, findSkuConflicts, skuConflictMessage } from "./skus";

describe("collectSkus", () => {
  it("збирає sku товару й варіантів з шляхами полів, пропускаючи порожні", () => {
    expect(
      collectSkus({ sku: " A-1 ", variants: [{ sku: "A-1-400" }, { sku: "" }, { sku: "A-1-2000" }] }),
    ).toEqual([
      { sku: "A-1", path: "sku" },
      { sku: "A-1-400", path: "variants.0.sku" },
      { sku: "A-1-2000", path: "variants.2.sku" },
    ]);
  });
});

describe("findSkuConflicts", () => {
  const dryFood = { id: 1, title: "Сухий корм для котів", sku: "CAT-1", variants: [{ sku: "CAT-1-400" }] };

  it("без збігів — без конфліктів", () => {
    expect(findSkuConflicts({ title: "Новий", sku: "NEW-1" }, [dryFood])).toEqual([]);
  });

  it("дубль між двома товарами", () => {
    const [conflict] = findSkuConflicts({ title: "Новий", sku: "CAT-1" }, [dryFood]);
    expect(conflict).toEqual({ sku: "CAT-1", path: "sku", productTitle: "Сухий корм для котів" });
    expect(skuConflictMessage(conflict)).toBe(
      "Артикул CAT-1 вже використовується в товарі «Сухий корм для котів»",
    );
  });

  it("дубль між товаром і варіантом іншого товару — в обидва боки", () => {
    expect(findSkuConflicts({ title: "Новий", sku: "CAT-1-400" }, [dryFood])).toEqual([
      { sku: "CAT-1-400", path: "sku", productTitle: "Сухий корм для котів" },
    ]);
    expect(
      findSkuConflicts({ title: "Новий", sku: "NEW-1", variants: [{ sku: "CAT-1" }] }, [dryFood]),
    ).toEqual([{ sku: "CAT-1", path: "variants.0.sku", productTitle: "Сухий корм для котів" }]);
  });

  it("дубль між двома варіантами одного товару і між товаром та його варіантом", () => {
    expect(
      findSkuConflicts({ title: "Наповнювач", sku: "LIT-1", variants: [{ sku: "LIT-5" }, { sku: "LIT-5" }] }, []),
    ).toEqual([{ sku: "LIT-5", path: "variants.1.sku", productTitle: "Наповнювач" }]);
    expect(findSkuConflicts({ title: "Наповнювач", sku: "LIT-1", variants: [{ sku: "LIT-1" }] }, [])).toEqual([
      { sku: "LIT-1", path: "variants.0.sku", productTitle: "Наповнювач" },
    ]);
  });

  it("ігнорує пробіли по краях, але розрізняє регістр — як unique-індекс у БД", () => {
    expect(findSkuConflicts({ title: "Новий", sku: " CAT-1 " }, [dryFood])).toHaveLength(1);
    expect(findSkuConflicts({ title: "Новий", sku: "cat-1" }, [dryFood])).toEqual([]);
  });

  it("не вважає конфліктом сам товар, що редагується", () => {
    expect(findSkuConflicts(dryFood, [dryFood])).toEqual([]);
  });
});
