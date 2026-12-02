import { describe, expect, it } from "vitest";

import { EMPTY_CONTACTS, parseContacts, parseLastOrder } from "./clientStorage";

const savedNp = {
  city: { ref: "db5c88c6-391c-11dd-90d9-001a92567626", name: "Запоріжжя", area: "Запорізька", type: "м." },
  kind: "branch",
  warehouse: {
    ref: "1ec09d9c-e1c2-11e3-8c4a-0050568002cf",
    number: "12",
    kind: "branch",
    shortAddress: "вул. Героїв Крут, 78",
    description: "Відділення №12 (до 200 кг): вул. Героїв Крут, 78",
    maxWeightKg: 200,
  },
};

describe("parseContacts", () => {
  it("ім'я й телефон; без вибору НП — np: null", () => {
    expect(parseContacts(JSON.stringify({ name: "Олена", phone: "+380 67 123 45 67" }))).toEqual({
      name: "Олена",
      phone: "+380 67 123 45 67",
      np: null,
    });
  });

  it("останній вибір Нової Пошти", () => {
    expect(parseContacts(JSON.stringify({ name: "Олена", phone: "", np: savedNp })).np).toEqual(savedNp);
  });

  it("зіпсований вибір НП — без нього; пункт іншого виду — лише місто", () => {
    expect(parseContacts(JSON.stringify({ np: { ...savedNp, city: { ...savedNp.city, ref: "x" } } })).np).toBeNull();
    expect(parseContacts(JSON.stringify({ np: { ...savedNp, kind: "postomat" } })).np).toMatchObject({ kind: "postomat", warehouse: null });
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
