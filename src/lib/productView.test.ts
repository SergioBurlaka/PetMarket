import { describe, expect, it } from "vitest";

import { buildCategoryTree } from "./catalog/categoryTree";
import { isInStock } from "./productDerived";
import { type ProductCardSource, productBadge, productImage, productPrice, toProductCard } from "./productView";

// Пробіл-роздільник тисяч у uk-UA — нерозривний; порівнюємо без нього
const plain = (s: string | null) => s?.replace(/\s/g, " ") ?? null;

const base: ProductCardSource = {
  id: 1,
  title: "Корм для котів",
  slug: "korm-dlia-kotiv",
  sku: "PM-1",
  unit: "piece",
  priceKopiyky: 12950,
  oldPriceKopiyky: null,
  stockQuantity: 3,
  minGrams: null,
  variants: null,
  badges: null,
  promoLabel: null,
};

describe("productPrice", () => {
  it("поштучно — «₴»", () => {
    expect(productPrice(base)).toEqual({ price: "129,50 ₴", oldPrice: null });
  });

  it("на вагу — «₴/кг»", () => {
    expect(productPrice({ ...base, unit: "kg", priceKopiyky: 18900 }).price).toBe("189 ₴/кг");
  });

  it("з фасуваннями — «від» найдешевшого, незалежно від порядку", () => {
    const product = {
      ...base,
      variants: [
        { label: "2 кг", sku: "A-2", priceKopiyky: 129900, stockQuantity: 1 },
        { label: "400 г", sku: "A-04", priceKopiyky: 32900, stockQuantity: 0 },
      ],
    };
    expect(plain(productPrice(product).price)).toBe("від 329 ₴");
  });

  it("стара ціна — лише якщо більша за поточну", () => {
    expect(plain(productPrice({ ...base, oldPriceKopiyky: 15000 }).oldPrice)).toBe("150 ₴");
    expect(productPrice({ ...base, oldPriceKopiyky: 12950 }).oldPrice).toBeNull();
    expect(productPrice({ ...base, oldPriceKopiyky: 9000 }).oldPrice).toBeNull();
  });

  it("стара ціна фасування береться з найдешевшого", () => {
    const product = {
      ...base,
      variants: [{ label: "400 г", sku: "A-04", priceKopiyky: 30000, oldPriceKopiyky: 35000, stockQuantity: 1 }],
    };
    expect(plain(productPrice(product).oldPrice)).toBe("350 ₴");
  });
});

describe("isInStock", () => {
  it("поштучно: є хоча б одна штука", () => {
    expect(isInStock(base)).toBe(true);
    expect(isInStock({ ...base, stockQuantity: 0 })).toBe(false);
  });

  it("на вагу: залишку вистачає на мінімальну покупку", () => {
    expect(isInStock({ ...base, unit: "kg", stockQuantity: 200, minGrams: 200 })).toBe(true);
    expect(isInStock({ ...base, unit: "kg", stockQuantity: 150, minGrams: 200 })).toBe(false);
    // без minGrams — мінімум за замовчуванням 50 г
    expect(isInStock({ ...base, unit: "kg", stockQuantity: 49 })).toBe(false);
    expect(isInStock({ ...base, unit: "kg", stockQuantity: 50 })).toBe(true);
  });

  it("з фасуваннями: хоч одне має залишок; власний залишок товару не враховується", () => {
    const variant = { label: "400 г", sku: "A-04", priceKopiyky: 100, stockQuantity: 0 };
    expect(isInStock({ ...base, stockQuantity: 5, variants: [variant] })).toBe(false);
    expect(isInStock({ ...base, stockQuantity: 0, variants: [variant, { ...variant, sku: "A-2", stockQuantity: 1 }] })).toBe(true);
  });
});

describe("productBadge", () => {
  it("пріоритет: акція → новинка → хіт", () => {
    expect(productBadge({ ...base, badges: ["hit", "new", "promo"], promoLabel: "3+1" })).toEqual({ kind: "promo", label: "3+1" });
    expect(productBadge({ ...base, badges: ["promo"] })).toEqual({ kind: "promo", label: "Акція" });
    expect(productBadge({ ...base, badges: ["hit", "new"] })).toEqual({ kind: "new", label: "Новинка" });
    expect(productBadge({ ...base, badges: ["hit"] })).toEqual({ kind: "hit", label: "Хіт" });
  });

  it("на вагу без інших бейджів — «На вагу», інакше бейджа нема", () => {
    expect(productBadge({ ...base, unit: "kg" })).toEqual({ kind: "weight", label: "На вагу" });
    expect(productBadge({ ...base, unit: "kg", badges: ["hit"] })?.kind).toBe("hit");
    expect(productBadge(base)).toBeNull();
    const variants = [{ label: "400 г", sku: "A-04", priceKopiyky: 32900, stockQuantity: 1 }];
    expect(productBadge({ ...base, unit: "kg", variants })).toBeNull();
  });
});

describe("productImage", () => {
  it("перше фото з розміром card; без фото — null", () => {
    const card = { url: "/api/media/file/a-600x600.webp", width: 600, height: 600 };
    expect(productImage({ ...base, images: [7, { alt: "Пакет корму", sizes: { card } }] })).toEqual({ ...card, alt: "Пакет корму" });
    expect(productImage({ ...base, images: [] })).toBeNull();
    expect(productImage({ ...base, images: [{ alt: "x", sizes: { card: { url: null } } }] })).toBeNull();
  });
});

describe("toProductCard", () => {
  const tree = buildCategoryTree([
    { id: 1, name: "Корм", slug: "food", parent: null, order: 0, icon: "bowl" },
    { id: 2, name: "Сухий", slug: "dry", parent: 1, order: 0, icon: "box" },
  ]);
  const toCard = (product: ProductCardSource) => toProductCard(product, tree);

  it("бренд — назва або null (без заглушок), посилання на товар, slug тварин", () => {
    const card = toCard({ ...base, brand: { name: "Optimeal" }, animals: [{ slug: "cat" }, 3] });
    expect(card.brand).toBe("Optimeal");
    expect(card.href).toBe("/product/korm-dlia-kotiv");
    expect(card.animals).toEqual(["cat"]);
    expect(toCard({ ...base, brand: 5 }).brand).toBeNull();
  });

  it("іконка заглушки фото — категорії першого рівня (зв'язок числом чи документом), без категорії — лапка", () => {
    expect(toCard({ ...base, category: 2 }).placeholderIcon).toBe("bowl");
    expect(toCard({ ...base, category: { id: 2 } }).placeholderIcon).toBe("bowl");
    expect(toCard(base).placeholderIcon).toBe("paw");
  });

  it("кошик з картки — лише поштучно без фасувань; інакше — на сторінку товару", () => {
    expect(toCard(base).quickAdd).toEqual({ sku: "PM-1", slug: "korm-dlia-kotiv", priceKopiyky: 12950 });
    expect(toCard({ ...base, unit: "kg" }).quickAdd).toBeNull();
    const variants = [{ label: "400 г", sku: "A-04", priceKopiyky: 32900, stockQuantity: 1 }];
    expect(toCard({ ...base, variants }).quickAdd).toBeNull();
  });

  it("дія кнопки: поштучно — add, на вагу — weight, фасування — packs (і на вагу з фасуваннями — packs)", () => {
    const variants = [{ label: "400 г", sku: "A-04", priceKopiyky: 32900, stockQuantity: 1 }];
    expect(toCard(base).action).toBe("add");
    expect(toCard({ ...base, unit: "kg" }).action).toBe("weight");
    expect(toCard({ ...base, variants }).action).toBe("packs");
    expect(toCard({ ...base, unit: "kg", variants }).action).toBe("packs");
    expect(toCard({ ...base, variants: [] }).action).toBe("add");
  });
});
