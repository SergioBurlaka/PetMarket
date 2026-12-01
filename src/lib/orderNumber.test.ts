import { describe, expect, it } from "vitest";

import { formatOrderNumber, nextOrderNumber, yearInKyiv } from "./orderNumber";

describe("yearInKyiv", () => {
  it("рахує рік за київським часом, а не UTC", () => {
    // 31.12.2026 22:30 UTC = 01.01.2027 00:30 у Києві (UTC+2 взимку)
    expect(yearInKyiv(new Date("2026-12-31T22:30:00Z"))).toBe(2027);
    expect(yearInKyiv(new Date("2026-12-31T21:30:00Z"))).toBe(2026);
  });
});

describe("formatOrderNumber", () => {
  it("доповнює номер нулями до 6 цифр", () => {
    expect(formatOrderNumber(2026, 1)).toBe("2026-000001");
    expect(formatOrderNumber(2026, 123456)).toBe("2026-123456");
  });
});

describe("nextOrderNumber", () => {
  it("перше замовлення року", () => {
    expect(nextOrderNumber(2026, null)).toBe("2026-000001");
  });

  it("наступний після останнього", () => {
    expect(nextOrderNumber(2026, "2026-000041")).toBe("2026-000042");
  });

  it("з нового року нумерація починається знову", () => {
    expect(nextOrderNumber(2027, "2026-000999")).toBe("2027-000001");
  });

  it("ігнорує номер у неочікуваному форматі", () => {
    expect(nextOrderNumber(2026, "abc")).toBe("2026-000001");
  });
});
