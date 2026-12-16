import { describe, expect, it } from "vitest";

import {
  commonHours,
  hideOnThreeCols,
  hitFilters,
  instagramHandle,
  siteImage,
  storeRouteUrl,
  telHref,
  toneAt,
  trimToFullRows,
} from "./homeView";

describe("hideOnThreeCols", () => {
  const hidden = (n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => hideOnThreeCols(i, n));

  it("ховає неповний останній ряд на 3 колонках", () => {
    expect(hidden(4)).toEqual([3]); // 4 → 3
    expect(hidden(8)).toEqual([6, 7]); // 8 → 6
    expect(hidden(5)).toEqual([3, 4]);
  });

  it("кратну 3 кількість не чіпає", () => {
    expect(hidden(3)).toEqual([]);
    expect(hidden(6)).toEqual([]);
  });

  it("менше 3 — не ховає нічого", () => {
    expect(hidden(2)).toEqual([]);
    expect(hidden(1)).toEqual([]);
    expect(hidden(0)).toEqual([]);
  });
});

describe("trimToFullRows", () => {
  const list = (n: number) => Array.from({ length: n }, (_, i) => i);

  it("обрізає до повних рядів", () => {
    expect(trimToFullRows(list(7), 4)).toEqual([0, 1, 2, 3]);
    expect(trimToFullRows(list(9), 4)).toEqual(list(8));
  });

  it("кратну кількість лишає як є", () => {
    expect(trimToFullRows(list(4), 4)).toEqual(list(4));
    expect(trimToFullRows(list(8), 4)).toEqual(list(8));
  });

  it("менше одного ряду — показує все", () => {
    expect(trimToFullRows(list(3), 4)).toEqual(list(3));
    expect(trimToFullRows([], 4)).toEqual([]);
  });
});

describe("hitFilters", () => {
  const animals = [
    { slug: "dog", name: "Собаки" },
    { slug: "cat", name: "Коти" },
    { slug: "fish", name: "Рибки" },
    { slug: "hamster", name: "Хом'яки" },
  ];

  it("«Усі» + лише тварини, що є серед хітів, у порядку з CMS", () => {
    const products = [{ animals: ["cat"] }, { animals: ["dog", "cat"] }, { animals: ["hamster"] }];
    expect(hitFilters(animals, products, { dog: "Собакам", cat: "Котам" })).toEqual([
      { id: "all", label: "Усі" },
      { id: "dog", label: "Собакам" },
      { id: "cat", label: "Котам" },
      { id: "hamster", label: "Хом'яки" },
    ]);
  });

  it("без хітів — лише «Усі»", () => {
    expect(hitFilters(animals, [], {})).toEqual([{ id: "all", label: "Усі" }]);
  });
});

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
    expect(instagramHandle("https://evilinstagram.com/shop")).toBeNull();
    expect(instagramHandle("javascript://instagram.com/%0aalert(1)")).toBeNull();
    expect(instagramHandle("http://instagram.com/shop")).toBeNull();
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

describe("siteImage", () => {
  const media = { alt: "Магазин на Центральному", sizes: { full: { url: null }, card: { url: "/api/media/file/s-600.webp" } } };

  it("перший наявний розмір за порядком", () => {
    expect(siteImage(media, ["full", "card"])).toEqual({ url: "/api/media/file/s-600.webp", alt: "Магазин на Центральному" });
  });

  it("фото нема, зв'язок не підставлений чи без розмірів — null (заглушка)", () => {
    expect(siteImage(null, ["card"])).toBeNull();
    expect(siteImage(undefined, ["card"])).toBeNull();
    expect(siteImage(7, ["card"])).toBeNull();
    expect(siteImage({ alt: "x", sizes: null }, ["card"])).toBeNull();
    expect(siteImage(media, ["full"])).toBeNull();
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
