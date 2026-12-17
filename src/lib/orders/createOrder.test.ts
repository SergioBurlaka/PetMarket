import { beforeEach, describe, expect, it } from "vitest";

import type { WarehouseWithCity } from "../novaPoshta/warehouses";
import { createMemoryRateLimiter } from "../rateLimit";
import { type CreatedOrder, createOrder, type CreateOrderDeps, type OrderDraft, type SpamReason, type StoredOrder } from "./createOrder";
import { issueFormToken } from "./formToken";
import type { SkuOffer } from "./offers";
import { checkoutMessages } from "./schema";

const SECRET = "s";
const T0 = 1_780_000_000_000;
const NOW = T0 + 30_000;
const KEY = "4f9c2a8e-1b7d-4c3e-9a6f-2d8b5e7c1a90";

const ZP_REF = "db5c88c6-391c-11dd-90d9-001a92567626";
const NP_WAREHOUSE: WarehouseWithCity = {
  ref: "1ec09d9c-e1c2-11e3-8c4a-0050568002cf",
  number: "12",
  kind: "branch",
  shortAddress: "вул. Героїв Крут, 78",
  description: "Відділення №12 (до 200 кг): вул. Героїв Крут, 78",
  maxWeightKg: 200,
  cityRef: ZP_REF,
  cityName: "Запоріжжя",
};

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

/** Фейкова «база»: товари, магазини, замовлення */
function setup(catalog: SkuOffer[] = [offer({ sku: "BOWL", productId: "5", priceKopiyky: 25000, stockQuantity: 1, packLabel: null })]) {
  const offers = new Map(catalog.map((o) => [o.sku, o]));
  const orders: (OrderDraft & { orderNumber: string })[] = [];
  const rejected: SpamReason[] = [];
  const errors: unknown[] = [];
  const created: CreatedOrder[] = [];
  /** «НП»: пункти за Ref; down — API не відповідає */
  const np = { warehouses: new Map([[NP_WAREHOUSE.ref, NP_WAREHOUSE]]), down: false };
  const deps: CreateOrderDeps = {
    secret: SECRET,
    rateLimiter: createMemoryRateLimiter({ limit: 5, windowMs: 600_000 }),
    findOffers: async (skus) => new Map([...offers].filter(([sku]) => skus.includes(sku))),
    findStoreAddress: async (id) => (id === 2 ? "вул. Чарівна, 145г" : null),
    findNpWarehouse: async (ref) => {
      if (np.down) throw new Error("np timeout");
      return np.warehouses.get(ref) ?? null;
    },
    findOrderByKey: async (key) => {
      const o = orders.find((x) => x.checkoutKey === key);
      if (!o) return null;
      const stored: StoredOrder = {
        orderNumber: o.orderNumber,
        phone: o.phone,
        deliveryMethod: o.deliveryMethod,
        npCity: o.npCity ?? null,
        npWarehouse: o.npWarehouse ?? null,
        npWarehouseKind: o.npWarehouseKind ?? null,
        storeAddress: o.store === 2 ? "вул. Чарівна, 145г" : null,
      };
      return stored;
    },
    insertOrder: async (draft) => {
      if (orders.some((o) => o.checkoutKey === draft.checkoutKey)) throw new Error("unique violation");
      const orderNumber = `2026-${String(orders.length + 1).padStart(6, "0")}`;
      orders.push({ ...draft, orderNumber });
      return { id: orders.length, orderNumber };
    },
    onCreated: (order) => {
      created.push(order);
    },
    logRejected: (reason) => rejected.push(reason),
    logError: (e) => errors.push(e),
  };
  return { deps, orders, rejected, errors, offers, np, created };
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
        npPoint: null,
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

  it("Нова Пошта, ручні поля (фолбек): назви з форми, без Ref-ів і позначки перевірки", async () => {
    const form = { ...request().form, deliveryMethod: "nova_poshta", storeId: "", npCity: "Київ", npWarehouse: "№5" };
    const result = await createOrder(request({ form }), ctx, env.deps);
    expect(result).toMatchObject({
      status: "ok",
      order: { deliveryMethod: "nova_poshta", npCity: "Київ", npWarehouse: "№5", npPoint: null },
    });
    expect(env.orders[0]).toMatchObject({ npCity: "Київ", npWarehouse: "№5" });
    expect(env.orders[0]).not.toHaveProperty("store");
    expect(env.orders[0]).not.toHaveProperty("npVerified");
    expect(env.orders[0]).not.toHaveProperty("npWarehouseRef");
  });

  describe("Нова Пошта з підказок (Ref-и)", () => {
    const npForm = (patch: Record<string, unknown> = {}) => ({
      ...request().form,
      deliveryMethod: "nova_poshta",
      storeId: "",
      npCity: "Запоріжжя",
      npWarehouse: "№12 · вул. Героїв Крут, 78",
      npCityRef: ZP_REF,
      npWarehouseRef: NP_WAREHOUSE.ref,
      npWarehouseKind: "branch",
      ...patch,
    });

    it("пункт належить місту — назви з відповіді НП, Ref-и, вид, перевірено", async () => {
      const result = await createOrder(request({ form: npForm() }), ctx, env.deps);
      expect(result).toMatchObject({
        status: "ok",
        order: { npCity: "Запоріжжя", npWarehouse: NP_WAREHOUSE.description, npPoint: "відділення №12" },
      });
      expect(env.orders[0]).toMatchObject({
        npCity: "Запоріжжя",
        npWarehouse: NP_WAREHOUSE.description,
        npCityRef: ZP_REF,
        npWarehouseRef: NP_WAREHOUSE.ref,
        npWarehouseKind: "branch",
        npVerified: true,
      });
    });

    it("підмінені назви й вид з форми при валідних Ref-ах не потрапляють у замовлення", async () => {
      const form = npForm({ npCity: "Київ", npWarehouse: "Поштомат №1 біля Хрещатика", npWarehouseKind: "postomat" });
      await createOrder(request({ form }), ctx, env.deps);
      expect(env.orders[0]).toMatchObject({ npCity: "Запоріжжя", npWarehouse: NP_WAREHOUSE.description, npWarehouseKind: "branch" });
      expect(JSON.stringify(env.orders[0])).not.toContain("Хрещатика");
      expect(JSON.stringify(env.orders[0])).not.toContain("Київ");
    });

    it("пункт з іншого міста — помилка біля поля, замовлення не створюється", async () => {
      const form = npForm({ npCityRef: "8d5a980d-391c-11dd-90d9-001a92567626" });
      const result = await createOrder(request({ form }), ctx, env.deps);
      expect(result).toEqual({ status: "invalid", fieldErrors: { npWarehouse: checkoutMessages.npWarehouseInvalid } });
      expect(env.orders).toHaveLength(0);
    });

    it("НП не знає такого пункту — помилка біля поля", async () => {
      const form = npForm({ npWarehouseRef: "00000000-0000-0000-0000-000000000000" });
      expect(await createOrder(request({ form }), ctx, env.deps)).toMatchObject({ status: "invalid" });
      expect(env.orders).toHaveLength(0);
    });

    it("НП не відповідає під час оформлення — назви з форми, Ref-и зберігаються, не перевірено", async () => {
      env.np.down = true;
      const result = await createOrder(request({ form: npForm() }), ctx, env.deps);
      expect(result).toMatchObject({ status: "ok", order: { npWarehouse: "№12 · вул. Героїв Крут, 78" } });
      expect(env.orders[0]).toMatchObject({
        npCity: "Запоріжжя",
        npWarehouse: "№12 · вул. Героїв Крут, 78",
        npCityRef: ZP_REF,
        npWarehouseRef: NP_WAREHOUSE.ref,
        npWarehouseKind: "branch",
        npVerified: false,
      });
      expect(env.errors).toHaveLength(1);
    });

    it("повтор з тим самим ключем — той самий підсумок з пунктом", async () => {
      await createOrder(request({ form: npForm() }), ctx, env.deps);
      const again = await createOrder(request({ form: npForm() }), ctx, env.deps);
      expect(again).toMatchObject({ status: "ok", order: { npPoint: "відділення №12" } });
      expect(env.orders).toHaveLength(1);
    });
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
  describe("onCreated — сповіщення про нове замовлення", () => {
    it("викликається один раз з id, номером, складом і адресою магазину", async () => {
      await createOrder(request(), ctx, env.deps);
      expect(env.created).toHaveLength(1);
      expect(env.created[0]).toMatchObject({
        id: 1,
        orderNumber: "2026-000001",
        customerName: "Олена Коваль",
        phone: "+380671234545",
        storeAddress: "вул. Чарівна, 145г",
        totalKopiyky: 50000,
        items: [{ sku: "BOWL", quantity: 2 }],
      });
    });

    it("не викликається при повторі з тим самим ключем", async () => {
      await createOrder(request(), ctx, env.deps);
      await createOrder(request(), ctx, env.deps);
      expect(env.created).toHaveLength(1);
    });

    it("не викликається, коли паралельний запит уже створив замовлення (raced)", async () => {
      const { deps } = env;
      let lookups = 0;
      const racing: CreateOrderDeps = {
        ...deps,
        findOrderByKey: async (key) => (lookups++ === 0 ? null : deps.findOrderByKey(key)),
        insertOrder: async () => {
          throw new Error("unique violation");
        },
      };
      env.orders.push({ status: "new", source: "site", checkoutKey: KEY, customerName: "x", phone: "+380671234545", items: [], totalKopiyky: 0, deliveryMethod: "pickup", store: 2, orderNumber: "2026-000001" });
      expect(await createOrder(request(), ctx, racing)).toMatchObject({ status: "ok", order: { orderNumber: "2026-000001" } });
      expect(env.created).toHaveLength(0);
    });

    it("не викликається при cart_changed, помилках валідації, спамі й збої бази", async () => {
      await createOrder(request({ seenTotalKopiyky: 1 }), ctx, env.deps);
      await createOrder(request({ form: { ...request().form, name: "О" } }), ctx, env.deps);
      await createOrder(request({ extraNote: "spam" }), ctx, env.deps);
      env.deps.insertOrder = async () => {
        throw new Error("db down");
      };
      await createOrder(request(), ctx, env.deps);
      expect(env.created).toHaveLength(0);
    });

    it("виняток в onCreated не змінює результат: ok, помилка в лозі", async () => {
      env.deps.onCreated = async () => {
        throw new Error("telegram down");
      };
      expect(await createOrder(request(), ctx, env.deps)).toMatchObject({ status: "ok", order: { orderNumber: "2026-000001" } });
      expect(env.orders).toHaveLength(1);
      expect(env.errors).toHaveLength(1);
    });
  });
});
