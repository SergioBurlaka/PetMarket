import { describe, expect, it } from "vitest";

import { commonHours, instagramHandle, storeRouteUrl, telHref, toneAt } from "./homeView";

describe("telHref", () => {
  it("нормалізує український номер у будь-якому записі", () => {
    expect(telHref("+38 (061) 123-45-67")).toBe("tel:+380611234567");
    expect(telHref("0611234567")).toBe("tel:+380611234567");
    expect(telHref("380 67 123 45 67")).toBe("tel:+380671234567");
  });

  it("порожній чи нерозпізнаний номер — null", () => {
    expect(telHref("")).toBeNull();
    expect(telHref(null)).toBeNull();
    expect(telHref("12345")).toBeNull();
  });
});

describe("instagramHandle", () => {
  it("бере ім'я профілю з посилання", () => {
    expect(instagramHandle("https://www.instagram.com/my_pets_shop_zp/")).toBe("@my_pets_shop_zp");
    expect(instagramHandle("https://instagram.com/shop?igsh=1")).toBe("@shop");
  });

  it("не посилання на Instagram — null", () => {
    expect(instagramHandle("")).toBeNull();
    expect(instagramHandle("не посилання")).toBeNull();
    expect(instagramHandle("https://example.com/shop")).toBeNull();
  });
});

describe("storeRouteUrl", () => {
  it("за координатами, якщо є", () => {
    expect(storeRouteUrl({ address: "вул. Щаслива, 9", lat: 47.8, lng: 35.1 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=47.8%2C35.1",
    );
  });

  it("інакше — за адресою в Запоріжжі", () => {
    expect(storeRouteUrl({ address: "вул. Щаслива, 9", lat: null })).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Запоріжжя, вул. Щаслива, 9")}`,
    );
  });
});

describe("commonHours", () => {
  it("спільний графік, якщо однаковий скрізь", () => {
    expect(commonHours([{ hours: "Пн–Пт 10–19" }, { hours: "Пн–Пт 10–19 " }])).toBe("Пн–Пт 10–19");
  });

  it("різні графіки чи порожньо — null", () => {
    expect(commonHours([{ hours: "A" }, { hours: "B" }])).toBeNull();
    expect(commonHours([{ hours: null }])).toBeNull();
    expect(commonHours([])).toBeNull();
  });
});

describe("toneAt", () => {
  it("ротує фони pink → lavender → powder", () => {
    expect([0, 1, 2, 3, 4].map(toneAt)).toEqual(["pink", "lavender", "powder", "pink", "lavender"]);
  });
});
