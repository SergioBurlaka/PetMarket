import { describe, expect, it } from "vitest";

import { MIN_STAFF_PASSWORD_LENGTH, staffPasswordError } from "./staffPassword";

describe("staffPasswordError", () => {
  it("пароль з 12 символів і довший — без помилки", () => {
    expect(staffPasswordError("a".repeat(MIN_STAFF_PASSWORD_LENGTH))).toBeNull();
    expect(staffPasswordError("довгий пароль з пробілами")).toBeNull();
  });

  it("коротший за 12 — помилка українською з мінімальною довжиною", () => {
    expect(staffPasswordError("a".repeat(MIN_STAFF_PASSWORD_LENGTH - 1))).toBe(
      "Пароль має містити щонайменше 12 символів.",
    );
    expect(staffPasswordError("abc")).not.toBeNull();
  });

  it("пароля в запиті нема (зміна імені чи ролі) — не перевіряємо", () => {
    expect(staffPasswordError(undefined)).toBeNull();
    expect(staffPasswordError("")).toBeNull();
    expect(staffPasswordError(null)).toBeNull();
  });
});
