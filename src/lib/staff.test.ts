import { describe, expect, it } from "vitest";

import { adminEditUrl, NEW_ORDERS_ADMIN_URL, NEW_ORDERS_COUNT_URL, staffFrom, totalDocsOf } from "./staff";

describe("staffFrom", () => {
  it("менеджер і адміністратор — з підписом ролі; ім'я, а без нього email", () => {
    expect(staffFrom({ user: { email: "m@shop.ua", name: "Оля", role: "manager" } })).toEqual({
      name: "Оля",
      role: "manager",
      roleLabel: "Менеджер",
    });
    expect(staffFrom({ user: { email: "a@shop.ua", name: "  ", role: "admin" } })).toMatchObject({
      name: "a@shop.ua",
      roleLabel: "Адміністратор",
    });
  });

  it("незалогінений, невідома роль чи зіпсована відповідь — null", () => {
    expect(staffFrom({ user: null })).toBeNull();
    expect(staffFrom({ user: { email: "x@shop.ua", role: "customer" } })).toBeNull();
    expect(staffFrom({ user: { email: "x@shop.ua" } })).toBeNull();
    expect(staffFrom(null)).toBeNull();
    expect(staffFrom("<html>")).toBeNull();
  });
});

describe("adminEditUrl", () => {
  it("документ колекції або глобальні налаштування для головної", () => {
    expect(adminEditUrl("product", 12)).toBe("/admin/collections/products/12");
    expect(adminEditUrl("category", 3)).toBe("/admin/collections/categories/3");
    expect(adminEditUrl("animal", 1)).toBe("/admin/collections/animals/1");
    expect(adminEditUrl("page", 5)).toBe("/admin/collections/pages/5");
    expect(adminEditUrl("home")).toBe("/admin/globals/siteSettings");
  });
});

describe("нові замовлення", () => {
  it("фільтр статусу «Нове» в адмінці й у count", () => {
    expect(decodeURIComponent(NEW_ORDERS_ADMIN_URL)).toBe("/admin/collections/orders?where[status][equals]=new");
    expect(decodeURIComponent(NEW_ORDERS_COUNT_URL)).toBe("/api/orders/count?where[status][equals]=new");
  });

  it("totalDocsOf — лише невід'ємне ціле", () => {
    expect(totalDocsOf({ totalDocs: 3 })).toBe(3);
    expect(totalDocsOf({ totalDocs: "3" })).toBeNull();
    expect(totalDocsOf(null)).toBeNull();
  });
});
