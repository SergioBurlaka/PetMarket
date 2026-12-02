import { describe, expect, it } from "vitest";

import { checkoutFieldErrors, checkoutFormSchema, checkoutMessages, MAX_ORDER_LINES, placeOrderSchema } from "./schema";

const pickup = {
  name: "Олена Коваль",
  phone: "+380 67 123 45 67",
  deliveryMethod: "pickup",
  storeId: "2",
  npCity: "",
  npWarehouse: "",
  comment: "",
};

const novaPoshta = { ...pickup, deliveryMethod: "nova_poshta", storeId: "", npCity: "Запоріжжя", npWarehouse: "Відділення №5" };

describe("checkoutFormSchema", () => {
  it("самовивіз: валідна форма, телефон нормалізується, зайві поля відкидаються", () => {
    const form = checkoutFormSchema.parse({ ...pickup, name: "  Олена Коваль " });
    expect(form).toEqual({ name: "Олена Коваль", phone: "+380671234567", deliveryMethod: "pickup", storeId: "2", comment: "" });
  });

  it("Нова Пошта: валідна форма", () => {
    expect(checkoutFormSchema.parse(novaPoshta)).toMatchObject({ npCity: "Запоріжжя", npWarehouse: "Відділення №5" });
  });

  it("Нова Пошта з підказок: Ref-и в нижньому регістрі, вид пункту", () => {
    const form = checkoutFormSchema.parse({
      ...novaPoshta,
      npCityRef: "DB5C88C6-391C-11DD-90D9-001A92567626",
      npWarehouseRef: "1ec09d9c-e1c2-11e3-8c4a-0050568002cf",
      npWarehouseKind: "branch",
    });
    expect(form).toMatchObject({ npCityRef: "db5c88c6-391c-11dd-90d9-001a92567626", npWarehouseKind: "branch" });
  });

  it("Нова Пошта: Ref-и й вид — або всі разом, або жодного; Ref — лише GUID", () => {
    const refs = { npCityRef: "db5c88c6-391c-11dd-90d9-001a92567626", npWarehouseRef: "1ec09d9c-e1c2-11e3-8c4a-0050568002cf" };
    const error = { npWarehouse: checkoutMessages.npWarehouseInvalid };
    expect(checkoutFieldErrors({ ...novaPoshta, ...refs })).toEqual(error);
    expect(checkoutFieldErrors({ ...novaPoshta, npCityRef: refs.npCityRef, npWarehouseKind: "branch" })).toEqual(error);
    // Ref не з підказок (підмінений) — запит не проходить схему; сервер відповість «rejected»
    expect(checkoutFormSchema.safeParse({ ...novaPoshta, ...refs, npWarehouseRef: "12", npWarehouseKind: "branch" }).success).toBe(false);
  });

  it("самовивіз вимагає магазин", () => {
    expect(checkoutFieldErrors({ ...pickup, storeId: "" })).toEqual({ storeId: checkoutMessages.storeId });
  });

  it("Нова Пошта вимагає місто й відділення (пробіли не рахуються)", () => {
    expect(checkoutFieldErrors({ ...novaPoshta, npCity: "  ", npWarehouse: "" })).toEqual({
      npCity: checkoutMessages.npCity,
      npWarehouse: checkoutMessages.npWarehouse,
    });
  });

  it("ім'я 2…60 символів, повний телефон, коментар до 500", () => {
    expect(checkoutFieldErrors({ ...pickup, name: "О", phone: "+380 67 12", comment: "x".repeat(501) })).toEqual({
      name: checkoutMessages.name,
      phone: checkoutMessages.phone,
      comment: checkoutMessages.comment,
    });
    expect(checkoutFieldErrors({ ...pickup, name: "О".repeat(61) })).toEqual({ name: checkoutMessages.name });
    expect(checkoutFieldErrors({ ...pickup, comment: "x".repeat(500) })).toEqual({});
  });

  it("невідомий спосіб отримання", () => {
    expect(checkoutFieldErrors({ ...pickup, deliveryMethod: "courier" })).toEqual({ deliveryMethod: checkoutMessages.deliveryMethod });
  });
});

describe("placeOrderSchema", () => {
  const request = {
    form: pickup,
    lines: [{ sku: "PM-0001", amount: 2, seenPriceKopiyky: 68900 }],
    seenTotalKopiyky: 137800,
    idempotencyKey: "4f9c2a8e-1b7d-4c3e-9a6f-2d8b5e7c1a90",
    formToken: "t",
    extraNote: "",
  };

  it("валідний запит", () => {
    expect(placeOrderSchema.safeParse(request).success).toBe(true);
  });

  it("кількість — ціле додатне; ціни — цілі копійки", () => {
    expect(placeOrderSchema.safeParse({ ...request, lines: [{ ...request.lines[0], amount: 1.5 }] }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...request, lines: [{ ...request.lines[0], amount: 0 }] }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...request, seenTotalKopiyky: 10.5 }).success).toBe(false);
  });

  it(`від 1 до ${MAX_ORDER_LINES} позицій без повторів`, () => {
    const lines = Array.from({ length: MAX_ORDER_LINES + 1 }, (_, i) => ({ sku: `S-${i}`, amount: 1, seenPriceKopiyky: 100 }));
    expect(placeOrderSchema.safeParse({ ...request, lines }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...request, lines: lines.slice(0, MAX_ORDER_LINES) }).success).toBe(true);
    expect(placeOrderSchema.safeParse({ ...request, lines: [] }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...request, lines: [request.lines[0], request.lines[0]] }).success).toBe(false);
  });

  it("ключ ідемпотентності — UUID", () => {
    expect(placeOrderSchema.safeParse({ ...request, idempotencyKey: "123" }).success).toBe(false);
  });
});
