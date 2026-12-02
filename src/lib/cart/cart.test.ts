import { describe, expect, it } from "vitest";

import {
  addItem,
  applyQuote,
  applyServerChanges,
  type Cart,
  cartCount,
  cartSubtotalKopiyky,
  EMPTY_CART,
  MAX_QUANTITY,
  orderLines,
  parseCart,
  type PieceItem,
  type QuoteLine,
  removeItem,
  serializeCart,
  setQuantity,
  type WeightItem,
} from "./cart";

const piece: PieceItem = {
  sku: "PM-0004-2000",
  productId: "4",
  slug: "korm",
  title: "Корм для котів",
  packLabel: "2 кг",
  image: null,
  priceKopiyky: 68900,
  preorder: false,
  unit: "piece",
  quantity: 1,
};

const weight: WeightItem = {
  sku: "PM-0001",
  productId: "1",
  slug: "korm-na-vahu",
  title: "Корм на вагу",
  packLabel: null,
  image: "/t.webp",
  priceKopiyky: 21900,
  preorder: false,
  unit: "kg",
  grams: 500,
  minGrams: 100,
  stepGrams: 10,
};

describe("addItem", () => {
  it("нова позиція додається в кінець", () => {
    const cart = addItem(addItem(EMPTY_CART, piece), weight);
    expect(cart.items.map((i) => i.sku)).toEqual(["PM-0004-2000", "PM-0001"]);
  });

  it("той самий sku — кількість сумується, ціна оновлюється", () => {
    const cart = addItem(addItem(EMPTY_CART, piece), { ...piece, quantity: 2, priceKopiyky: 70000 });
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]).toMatchObject({ quantity: 3, priceKopiyky: 70000 });
  });

  it("кількість не більша за MAX_QUANTITY", () => {
    const cart = addItem(addItem(EMPTY_CART, { ...piece, quantity: 60 }), { ...piece, quantity: 60 });
    expect(cart.items[0]).toMatchObject({ quantity: MAX_QUANTITY });
  });

  it("вага сумується й обмежується 10 кг", () => {
    let cart = addItem(addItem(EMPTY_CART, weight), { ...weight, grams: 750 });
    expect(cart.items[0]).toMatchObject({ grams: 1250 });
    cart = addItem(cart, { ...weight, grams: 9000 });
    expect(cart.items[0]).toMatchObject({ grams: 10_000 });
  });

  it("позначка «під замовлення» зберігається при злитті", () => {
    const cart = addItem(addItem(EMPTY_CART, { ...piece, preorder: true }), piece);
    expect(cart.items[0].preorder).toBe(true);
  });
});

describe("setQuantity / removeItem", () => {
  const cart: Cart = { items: [piece, weight] };

  it("штуки — 1…99, вага — до кроку", () => {
    expect(setQuantity(cart, piece.sku, 150).items[0]).toMatchObject({ quantity: MAX_QUANTITY });
    expect(setQuantity(cart, weight.sku, 754).items[1]).toMatchObject({ grams: 750 });
  });

  it("0 — видаляє позицію", () => {
    expect(setQuantity(cart, piece.sku, 0).items.map((i) => i.sku)).toEqual([weight.sku]);
    expect(removeItem(cart, weight.sku).items.map((i) => i.sku)).toEqual([piece.sku]);
  });
});

describe("cartCount / cartSubtotalKopiyky", () => {
  it("позиції й сума: штуки × ціна, вага — за кг", () => {
    const cart: Cart = { items: [{ ...piece, quantity: 2 }, weight] };
    expect(cartCount(cart)).toBe(2);
    // 2 × 689 ₴ + 500 г × 219 ₴/кг = 1378 + 109,50
    expect(cartSubtotalKopiyky(cart)).toBe(148750);
    expect(cartSubtotalKopiyky(EMPTY_CART)).toBe(0);
  });
});

describe("parseCart", () => {
  it("туди й назад", () => {
    const cart: Cart = { items: [piece, weight] };
    expect(parseCart(serializeCart(cart))).toEqual(cart);
  });

  it("пошкоджений JSON або не той формат — порожній кошик", () => {
    expect(parseCart(null)).toEqual(EMPTY_CART);
    expect(parseCart("{oops")).toEqual(EMPTY_CART);
    expect(parseCart("null")).toEqual(EMPTY_CART);
    expect(parseCart('{"items":"x"}')).toEqual(EMPTY_CART);
  });

  it("зіпсовані позиції відкидаються, решта лишається", () => {
    const json = JSON.stringify({
      items: [piece, { ...piece, sku: "" }, { ...piece, sku: "X", priceKopiyky: 1.5 }, { ...weight, grams: -1 }, 42],
    });
    expect(parseCart(json).items.map((i) => i.sku)).toEqual([piece.sku]);
  });

  it("кількість поза межами вирівнюється, дублікати зливаються", () => {
    const json = JSON.stringify({ items: [{ ...piece, quantity: 500 }, { ...weight, grams: 333 }, weight] });
    const cart = parseCart(json);
    expect(cart.items[0]).toMatchObject({ quantity: MAX_QUANTITY });
    expect(cart.items[1]).toMatchObject({ grams: 830 });
  });
});

const fresh = (sku: string, patch: Partial<Extract<QuoteLine, { status: "ok" }>> = {}): QuoteLine => ({
  sku,
  status: "ok",
  productId: "4",
  slug: "korm",
  title: "Корм для котів",
  packLabel: "2 кг",
  image: null,
  unit: "piece",
  priceKopiyky: 68900,
  inStock: true,
  minGrams: 100,
  stepGrams: 10,
  ...patch,
});

describe("applyQuote", () => {
  const cart: Cart = { items: [piece, weight] };

  it("змінена ціна оновлюється й запам'ятовується стара", () => {
    const result = applyQuote(cart, [fresh(piece.sku, { priceKopiyky: 71900 }), fresh(weight.sku, { unit: "kg", priceKopiyky: 21900 })]);
    expect(result.cart.items[0]).toMatchObject({ priceKopiyky: 71900 });
    expect(result.priceChanged).toEqual(new Map([[piece.sku, 68900]]));
    expect(result.unavailable.size).toBe(0);
  });

  it("підмінена в localStorage ціна замінюється серверною", () => {
    const tampered: Cart = { items: [{ ...piece, priceKopiyky: 1 }] };
    expect(applyQuote(tampered, [fresh(piece.sku)]).cart.items[0].priceKopiyky).toBe(68900);
  });

  it("нема в продажу або змінилась одиниця — unavailable, позиція лишається", () => {
    const result = applyQuote(cart, [{ sku: piece.sku, status: "unavailable" }, fresh(weight.sku, { unit: "piece" })]);
    expect(result.unavailable).toEqual(new Set([piece.sku, weight.sku]));
    expect(result.cart.items).toHaveLength(2);
  });

  it("наявність і новий крок ваги: preorder і переокруглення", () => {
    const result = applyQuote(cart, [fresh(piece.sku, { inStock: false }), fresh(weight.sku, { unit: "kg", priceKopiyky: 21900, stepGrams: 300, minGrams: 300 })]);
    expect(result.cart.items[0]).toMatchObject({ preorder: true });
    expect(result.cart.items[1]).toMatchObject({ grams: 600, stepGrams: 300, preorder: false });
  });
});

describe("orderLines / applyServerChanges", () => {
  const cart: Cart = { items: [{ ...piece, quantity: 2 }, weight] };

  it("в оформлення йдуть лише sku, кількість і побачена ціна", () => {
    expect(orderLines(cart)).toEqual([
      { sku: piece.sku, amount: 2, seenPriceKopiyky: 68900 },
      { sku: weight.sku, amount: 500, seenPriceKopiyky: 21900 },
    ]);
  });

  it("нові ціни й виправлена кількість від сервера", () => {
    const next = applyServerChanges(cart, [
      { sku: piece.sku, change: "price", oldPriceKopiyky: 68900, newPriceKopiyky: 70000 },
      { sku: weight.sku, change: "amount", amount: 600, minGrams: 100, stepGrams: 10 },
      { sku: "GONE", change: "unavailable" },
    ]);
    expect(next.items[0]).toMatchObject({ priceKopiyky: 70000, quantity: 2 });
    expect(next.items[1]).toMatchObject({ grams: 600 });
  });

  it("вага від сервера — разом із новими правилами, і після перечитування кошика не змінюється", () => {
    const next = applyServerChanges({ items: [{ ...weight, stepGrams: 100 }] }, [
      { sku: weight.sku, change: "amount", amount: 550, minGrams: 50, stepGrams: 50 },
    ]);
    expect(next.items[0]).toMatchObject({ grams: 550, minGrams: 50, stepGrams: 50 });
    expect(parseCart(serializeCart(next)).items[0]).toMatchObject({ grams: 550 });
  });
});
