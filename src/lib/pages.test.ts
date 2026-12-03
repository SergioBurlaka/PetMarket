import { describe, expect, it } from "vitest";

import { formatUpdatedAt, isPageSlug, PAGE_SLUGS, sellerLine, sellerRows } from "./pages";
import { isReservedSlug } from "./reservedSlugs";

describe("сторінки", () => {
  it("кожна адреса сторінки зарезервована — тварина її не перекриє", () => {
    for (const slug of PAGE_SLUGS) expect(isReservedSlug(slug)).toBe(true);
  });

  it("isPageSlug — лише п'ять фіксованих", () => {
    expect(isPageSlug("terms")).toBe(true);
    expect(isPageSlug("faq")).toBe(false);
    expect(isPageSlug(undefined)).toBe(false);
  });
});

describe("sellerLine", () => {
  it("найменування й код", () => {
    expect(sellerLine({ name: "ФОП Тест Тест Тестович", taxId: "0000000000" })).toBe("ФОП Тест Тест Тестович, РНОКПП 0000000000");
  });

  it("лише найменування", () => {
    expect(sellerLine({ name: " ФОП Тест ", taxId: "  " })).toBe("ФОП Тест");
  });

  it("порожньо — null; код без найменування — теж null", () => {
    expect(sellerLine({ name: "", taxId: null })).toBeNull();
    expect(sellerLine({ name: null, taxId: "0000000000" })).toBeNull();
  });
});

describe("sellerRows", () => {
  const phone = { label: "+38 (067) 123-45-67", href: "tel:+380671234567" };

  it("заповнені поля — рядки в порядку макета, телефон і email — посилання", () => {
    const rows = sellerRows({ name: "ФОП Тест", taxId: "0000000000", address: "м. Запоріжжя", email: "shop@example.com" }, phone);
    expect(rows.map((r) => r.label)).toEqual(["Найменування", "РНОКПП", "Адреса", "Телефон", "Email"]);
    expect(rows[3].href).toBe("tel:+380671234567");
    expect(rows[4].href).toBe("mailto:shop@example.com");
  });

  it("порожні поля пропускаються", () => {
    const rows = sellerRows({ name: "ФОП Тест", taxId: " ", address: null }, null);
    expect(rows).toEqual([{ label: "Найменування", value: "ФОП Тест" }]);
  });

  it("лише телефон — блоку немає", () => {
    expect(sellerRows({}, phone)).toEqual([]);
  });
});

describe("formatUpdatedAt", () => {
  it("дата без «р.», за київським часом", () => {
    expect(formatUpdatedAt("2026-12-03T10:00:00.000Z")).toBe("3 грудня 2026");
    // 23:30 UTC 31 грудня — у Києві вже 1 січня
    expect(formatUpdatedAt("2026-12-31T23:30:00.000Z")).toBe("1 січня 2027");
  });

  it("порожня чи некоректна — null", () => {
    expect(formatUpdatedAt(null)).toBeNull();
    expect(formatUpdatedAt("не дата")).toBeNull();
  });
});
