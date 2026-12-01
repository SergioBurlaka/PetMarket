import { describe, expect, it } from "vitest";

import { formatOrderNumber, nextOrderNumber } from "./orderNumber";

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
