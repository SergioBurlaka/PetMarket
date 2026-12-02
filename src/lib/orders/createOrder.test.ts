import { beforeEach, describe, expect, it } from "vitest";

import { createMemoryRateLimiter } from "../rateLimit";
import { createOrder, type CreateOrderDeps, type OrderDraft, type SpamReason, type StoredOrder } from "./createOrder";
import { issueFormToken } from "./formToken";
import type { SkuOffer } from "./offers";
import { checkoutMessages } from "./schema";

const SECRET = "s";
const T0 = 1_780_000_000_000;
const NOW = T0 + 30_000;
const KEY = "4f9c2a8e-1b7d-4c3e-9a6f-2d8b5e7c1a90";

const offer = (o: Partial<SkuOffer> & Pick<SkuOffer, "sku">): SkuOffer => ({
  productId: "1",
  slug: "p",
  title: "Товар",
  brand: null,
  packLabel: null,
  image: null,
  unit: "piece",
  priceKopiyky: 10000,
  stockQuantity: 10,
  minGrams: 100,
  stepGrams: 10,
  ...o,
});

/** Фейкова «база»: товари, магазини, замовлення */
function setup(catalog: SkuOffer[] = [offer({ sku: "BOWL", productId: "5", priceKopiyky: 25000, stockQuantity: 1, packLabel: null })]) {
  const offers = new Map(catalog.map((o) => [o.sku, o]));
  const orders: (OrderDraft & { orderNumber: string })[] = [];
  const rejected: SpamReason[] = [];
  const errors: unknown[] = [];
  const deps: CreateOrderDeps = {
    secret: SECRET,
    rateLimiter: createMemoryRateLimiter({ limit: 5, windowMs: 600_000 }),
    findOffers: async (skus) => new Map([...offers].filter(([sku]) => skus.includes(sku))),
    findStoreAddress: async (id) => (id === 2 ? "вул. Чарівна, 145г" : null),
    findOrderByKey: async (key) => {
      const o = orders.find((x) => x.checkoutKey === key);
      if (!o) return null;
      const stored: StoredOrder = {
        orderNumber: o.orderNumber,
        phone: o.phone,
        deliveryMethod: o.deliveryMethod,
        npCity: o.npCity ?? null,
        npWarehouse: o.npWarehouse ?? null,
        storeAddress: o.store === 2 ? "вул. Чарівна, 145г" : null,
      };
      return stored;
    },
    insertOrder: async (draft) => {
      if (orders.some((o) => o.checkoutKey === draft.checkoutKey)) throw new Error("unique violation");
      const orderNumber = `2026-${String(orders.length + 1).padStart(6, "0")}`;
      orders.push({ ...draft, orderNumber });
      return { orderNumber };
    },
    logRejected: (reason) => rejected.push(reason),
    logError: (e) => errors.push(e),
  };
  return { deps, orders, rejected, errors, offers };
}

const request = (patch: Record<string, unknown> = {}) => ({
  form: {
    name: "Олена Коваль",
    phone: "+380 67 123 45 45",
    deliveryMethod: "pickup",
    storeId: "2",
    npCity: "",
    npWarehouse: "",
    comment: "",
  },
  lines: [{ sku: "BOWL", amount: 2, seenPriceKopiyky: 25000 }],
  seenTotalKopiyky: 50000,
  idempotencyKey: KEY,
  formToken: issueFormToken(SECRET, T0),
  extraNote: "",
  ...patch,
});

const ctx = { ip: "10.0.0.1", now: NOW };

describe("createOrder", () => {
  let env: ReturnType<typeof setup>;
  beforeEach(() => {
    env = setup();
  });

  it("створює замовлення з цінами з бази: Нове, з сайту, preorder за залишком", async () => {
    const result = await createOrder(request(), ctx, env.deps);
    expect(result).toEqual({
      status: "ok",
      order: {
        orderNumber: "2026-000001",
        phoneMasked: "+380 67 *** ** 45",
        deliveryMethod: "pickup",
        npCity: null,
        npWarehouse: null,
        storeAddress: "вул. Чарівна, 145г",
      },
    });
    expect(env.orders[0]).toMatchObject({
      status: "new",
      source: "site",
      phone: "+380671234545",
      store: 2,
      totalKopiyky: 50000,
      items: [{ product: 5, sku: "BOWL", unit: "piece", quantity: 2, priceKopiyky: 25000, totalKopiyky: 50000, preorder: true }],
    });
    expect(env.orders[0]).not.toHaveProperty("npCity");
  });

  it("Нова Пошта: місто й відділення в замовленні", async () => {
    const form = { ...request().form, deliveryMethod: "nova_poshta", storeId: "", npCity: "Київ", npWarehouse: "№5" };
    const result = await createOrder(request({ form }), ctx, env.deps);
    expect(result).toMatchObject({ status: "ok", order: { deliveryMethod: "nova_poshta", npCity: "Київ", npWarehouse: "№5" } });
    expect(env.orders[0]).toMatchObject({ npCity: "Київ", npWarehouse: "№5" });
    expect(env.orders[0]).not.toHaveProperty("store");
  });

  describe("ціни змінились — замовлення не створюється", () => {
    it("інша ціна позиції", async () => {
      env.offers.set("BOWL", offer({ sku: "BOWL", priceKopiyky: 27000 }));
      const result = await createOrder(request(), ctx, env.deps);
      expect(result).toEqual({
        status: "cart_changed",
        changes: [{ sku: "BOWL", change: "price", oldPriceKopiyky: 25000, newPriceKopiyky: 27000 }],
      });
      expect(env.orders).toHaveLength(0);
    });

    it("інший підсумок, навіть якщо ціни позицій збігаються", async () => {
      const result = await createOrder(request({ seenTotalKopiyky: 40000 }), ctx, env.deps);
      expect(result).toEqual({ status: "cart_changed", changes: [] });
      expect(env.orders).toHaveLength(0);
    });

    it("товар знято з продажу / фасування зникло", async () => {
      env.offers.delete("BOWL");
      const result = await createOrder(request(), ctx, env.deps);
      expect(result).toEqual({ status: "cart_changed", changes: [{ sku: "BOWL", change: "unavailable" }] });
      expect(env.orders).toHaveLength(0);
    });

    it("після оновлення кошика повторне «Підтвердити» проходить", async () => {
      env.offers.set("BOWL", offer({ sku: "BOWL", priceKopiyky: 27000 }));
      await createOrder(request(), ctx, env.deps);
      const retry = request({ lines: [{ sku: "BOWL", amount: 2, seenPriceKopiyky: 27000 }], seenTotalKopiyky: 54000 });
      expect(await createOrder(retry, ctx, env.deps)).toMatchObject({ status: "ok" });
      expect(env.orders[0].totalKopiyky).toBe(54000);
    });
  });

  it("змінилась лише наявність — не блокує, позиція з preorder", async () => {
    env.offers.set("BOWL", offer({ sku: "BOWL", priceKopiyky: 25000, stockQuantity: 0 }));
    expect(await createOrder(request(), ctx, env.deps)).toMatchObject({ status: "ok" });
    expect(env.orders[0].items[0].preorder).toBe(true);
  });

  it("повтор з тим самим ключем — те саме замовлення, без дубля", async () => {
    const first = await createOrder(request(), ctx, env.deps);
    const second = await createOrder(request(), ctx, env.deps);
    expect(second).toEqual(first);
    expect(env.orders).toHaveLength(1);
  });

  it("гонка двох запитів з одним ключем: unique-індекс + повторний пошук", async () => {
    const { deps, orders } = env;
    let lookups = 0;
    // Перший пошук «не бачить» замовлення, яке вже вставив паралельний запит
    const racing: CreateOrderDeps = {
      ...deps,
      findOrderByKey: async (key) => (lookups++ === 0 ? null : deps.findOrderByKey(key)),
    };
    await deps.insertOrder({ ...(await draftFor()), checkoutKey: KEY });
    const result = await createOrder(request(), ctx, racing);
    expect(result).toMatchObject({ status: "ok", order: { orderNumber: "2026-000001" } });
    expect(orders).toHaveLength(1);

    async function draftFor(): Promise<OrderDraft> {
      return { status: "new", source: "site", checkoutKey: KEY, customerName: "x", phone: "+380671234545", items: [], totalKopiyky: 0, deliveryMethod: "pickup", store: 2 };
    }
  });

  describe("валідація на сервері", () => {
    it("помилки полів форми", async () => {
      const form = { ...request().form, name: "О", phone: "+380 67 12" };
      expect(await createOrder(request({ form }), ctx, env.deps)).toEqual({
        status: "invalid",
        fieldErrors: { name: checkoutMessages.name, phone: checkoutMessages.phone },
      });
    });

    it("неіснуючий магазин", async () => {
      const form = { ...request().form, storeId: "99" };
      expect(await createOrder(request({ form }), ctx, env.deps)).toEqual({
        status: "invalid",
        fieldErrors: { storeId: checkoutMessages.storeId },
      });
    });

    it("зіпсовані позиції — загальна помилка, у лозі bad_request", async () => {
      const result = await createOrder(request({ lines: [{ sku: "BOWL", amount: -1, seenPriceKopiyky: 0 }] }), ctx, env.deps);
      expect(result).toEqual({ status: "error", reason: "rejected" });
      expect(env.rejected).toEqual(["bad_request"]);
    });
  });

  describe("захист від спаму", () => {
    it("заповнена пастка — помилка, замовлення нема, причина в лозі", async () => {
      expect(await createOrder(request({ extraNote: "buy now" }), ctx, env.deps)).toEqual({ status: "error", reason: "rejected" });
      expect(env.orders).toHaveLength(0);
      expect(env.rejected).toEqual(["honeypot"]);
    });

    it("форма відправлена швидше за 2 с", async () => {
      const result = await createOrder(request(), { ...ctx, now: T0 + 800 }, env.deps);
      expect(result).toEqual({ status: "error", reason: "rejected" });
      expect(env.rejected).toEqual(["too_fast"]);
    });

    it("підроблений токен", async () => {
      expect(await createOrder(request({ formToken: `${T0 - 60_000}.abc` }), ctx, env.deps)).toMatchObject({ status: "error" });
      expect(env.rejected).toEqual(["bad_token"]);
    });

    it("ліміт за IP: шосте замовлення за 10 хв відхиляється", async () => {
      for (let i = 0; i < 5; i++) {
        const key = `4f9c2a8e-1b7d-4c3e-9a6f-2d8b5e7c1a9${i}`;
        expect(await createOrder(request({ idempotencyKey: key }), ctx, env.deps)).toMatchObject({ status: "ok" });
      }
      const sixth = await createOrder(request({ idempotencyKey: "4f9c2a8e-1b7d-4c3e-9a6f-2d8b5e7c1a99" }), ctx, env.deps);
      expect(sixth).toEqual({ status: "error", reason: "rate_limited" });
      expect(env.rejected).toEqual(["rate_limit"]);
      // Інший IP — не зачеплений
      const other = await createOrder(request({ idempotencyKey: "4f9c2a8e-1b7d-4c3e-9a6f-2d8b5e7c1a98" }), { ...ctx, ip: "10.0.0.2" }, env.deps);
      expect(other).toMatchObject({ status: "ok" });
    });
  });

  it("номер зайняв паралельний запит — вставка повторюється", async () => {
    const insert = env.deps.insertOrder;
    let calls = 0;
    env.deps.insertOrder = async (draft) => {
      if (calls++ === 0) throw new Error("duplicate orderNumber");
      return insert(draft);
    };
    expect(await createOrder(request(), ctx, env.deps)).toMatchObject({ status: "ok" });
    expect(calls).toBe(2);
    expect(env.orders).toHaveLength(1);
  });

  it("сторінка відкрита понад добу — expired, покупець оновлює сторінку", async () => {
    const result = await createOrder(request(), { ...ctx, now: T0 + 25 * 60 * 60 * 1000 }, env.deps);
    expect(result).toEqual({ status: "error", reason: "expired" });
  });

  it("збій бази — загальна помилка, лог без даних покупця", async () => {
    env.deps.insertOrder = async () => {
      throw new Error("db down");
    };
    expect(await createOrder(request(), ctx, env.deps)).toEqual({ status: "error", reason: "server" });
    expect(env.errors).toHaveLength(1);
  });
});
