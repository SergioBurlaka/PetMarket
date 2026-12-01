import { describe, expect, it } from "vitest";

import { deriveProductFields, isInStock } from "./productDerived";

const piece = { unit: "piece" as const, priceKopiyky: 10000, stockQuantity: 5 };

describe("deriveProductFields", () => {
  it("поштучно: ціна товару, наявність за залишком", () => {
    expect(deriveProductFields(piece)).toEqual({ minPriceKopiyky: 10000, inStock: true, hasDiscount: false, sortWeight: 0 });
    expect(deriveProductFields({ ...piece, stockQuantity: 0 }).inStock).toBe(false);
  });

  it("з фасуваннями: найменша ціна фасування, а не товару", () => {
    const product = {
      ...piece,
      priceKopiyky: 99999,
      stockQuantity: 0,
      variants: [
        { priceKopiyky: 129900, stockQuantity: 0 },
        { priceKopiyky: 32900, stockQuantity: 0 },
      ],
    };
    expect(deriveProductFields(product).minPriceKopiyky).toBe(32900);
    expect(deriveProductFields(product).inStock).toBe(false);
    product.variants[0].stockQuantity = 2;
    expect(deriveProductFields(product).inStock).toBe(true);
  });

  it("на вагу: ціна за кг, наявність — якщо залишку вистачає на мінімум", () => {
    const kg = { unit: "kg" as const, priceKopiyky: 18900, stockQuantity: 199, minGrams: 200 };
    expect(deriveProductFields(kg).minPriceKopiyky).toBe(18900);
    expect(isInStock(kg)).toBe(false);
    expect(isInStock({ ...kg, stockQuantity: 200 })).toBe(true);
    // Без minGrams — мінімум за замовчуванням 100 г
    expect(isInStock({ ...kg, minGrams: null, stockQuantity: 100 })).toBe(true);
    expect(isInStock({ ...kg, minGrams: null, stockQuantity: 99 })).toBe(false);
  });

  it("знижка — лише коли стара ціна більша за поточну", () => {
    expect(deriveProductFields({ ...piece, oldPriceKopiyky: 12000 }).hasDiscount).toBe(true);
    expect(deriveProductFields({ ...piece, oldPriceKopiyky: 10000 }).hasDiscount).toBe(false);
    expect(deriveProductFields({ ...piece, oldPriceKopiyky: null }).hasDiscount).toBe(false);
    const variants = [
      { priceKopiyky: 100, stockQuantity: 1 },
      { priceKopiyky: 200, oldPriceKopiyky: 250, stockQuantity: 1 },
    ];
    expect(deriveProductFields({ ...piece, variants }).hasDiscount).toBe(true);
  });

  it("хіт піднімається в «популярних»", () => {
    expect(deriveProductFields({ ...piece, badges: ["new", "hit"] }).sortWeight).toBe(1);
    expect(deriveProductFields({ ...piece, badges: ["promo"] }).sortWeight).toBe(0);
  });
});
