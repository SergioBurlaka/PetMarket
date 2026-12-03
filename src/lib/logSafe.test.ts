import { describe, expect, it } from "vitest";

import { logSafeMessage } from "./logSafe";

describe("logSafeMessage", () => {
  it("помилка БД — SQL без параметрів (там ім'я й телефон)", () => {
    const error = new Error('Failed query: update "orders" set "customer_name" = $1, "phone" = $2\nparams: Олена,+380671234567');
    const message = logSafeMessage(error);
    expect(message).toBe('Failed query: update "orders" set "customer_name" = $1, "phone" = $2');
    expect(message).not.toContain("Олена");
    expect(message).not.toContain("380671234567");
  });

  it("звичайна помилка — як є; не Error — без подробиць", () => {
    expect(logSafeMessage(new Error("db down"))).toBe("db down");
    expect(logSafeMessage({ phone: "+380671234567" })).toBe("невідома помилка");
  });
});
