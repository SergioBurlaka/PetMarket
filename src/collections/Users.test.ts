import { ValidationError } from "payload";
import { describe, expect, it } from "vitest";

import { Users } from "./Users";

// Хук довжини пароля: саме beforeOperation, щоб покрити й відновлення пароля (resetPassword)
const checkPassword = Users.hooks?.beforeOperation?.[0];
const run = (operation: string, data?: Record<string, unknown>) =>
  checkPassword?.({ operation, args: { data } } as never);

describe("Users: пароль щонайменше 12 символів", () => {
  it.each(["create", "update", "resetPassword"])("%s з коротким паролем — ValidationError", (operation) => {
    expect(() => run(operation, { password: "short-pass" })).toThrow(ValidationError);
  });

  it.each(["create", "update", "resetPassword"])("%s з паролем від 12 символів — пропускає", (operation) => {
    const args = { data: { password: "a".repeat(12) } };
    expect(checkPassword?.({ operation, args } as never)).toBe(args);
  });

  it("оновлення без пароля (ім'я, роль) — не перевіряється", () => {
    expect(() => run("update", { name: "Олена" })).not.toThrow();
  });

  it("вхід і відновлення за email — не перевіряються (там пароль не задається)", () => {
    expect(() => run("login", { password: "short" })).not.toThrow();
    expect(() => run("forgotPassword", { email: "a@b.c" })).not.toThrow();
  });
});
