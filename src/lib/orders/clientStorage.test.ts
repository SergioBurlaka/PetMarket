import { describe, expect, it } from "vitest";

import { EMPTY_CONTACTS, parseContacts, parseLastOrder } from "./clientStorage";

describe("parseContacts", () => {
  it("ім'я й телефон", () => {
    expect(parseContacts(JSON.stringify({ name: "Олена", phone: "+380 67 123 45 67" }))).toEqual({ name: "Олена", phone: "+380 67 123 45 67" });
  });

  it("порожньо чи зіпсовано — порожні поля", () => {
    expect(parseContacts(null)).toEqual(EMPTY_CONTACTS);
    expect(parseContacts("{oops")).toEqual(EMPTY_CONTACTS);
    expect(parseContacts(JSON.stringify({ name: 5 }))).toEqual(EMPTY_CONTACTS);
  });
});

describe("parseLastOrder", () => {
  const order = {
    orderNumber: "2026-000123",
    phoneMasked: "+380 67 *** ** 45",
    deliveryMethod: "nova_poshta",
    npCity: "Запоріжжя",
    npWarehouse: "Відділення №5",
    npPoint: "відділення №5",
    storeAddress: null,
  };

  it("валідний підсумок", () => {
    expect(parseLastOrder(JSON.stringify(order))).toEqual(order);
  });

  it("чужий формат номера, спосіб доставки чи зіпсований JSON — null", () => {
    expect(parseLastOrder(JSON.stringify({ ...order, orderNumber: "<script>" }))).toBeNull();
    expect(parseLastOrder(JSON.stringify({ ...order, deliveryMethod: "courier" }))).toBeNull();
    expect(parseLastOrder("{")).toBeNull();
    expect(parseLastOrder(null)).toBeNull();
  });
});
