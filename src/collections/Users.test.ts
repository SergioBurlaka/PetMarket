import { NotFound, ValidationError } from "payload";
import { describe, expect, it } from "vitest";

import { canonicalAuthPath, checkStaffPassword, Users } from "./Users";

const run = (operation: string, data?: Record<string, unknown>) =>
  checkStaffPassword({ operation, args: { data } } as never);

describe("Users: хуки beforeOperation", () => {
  it("підключені обидва: шлях входу й довжина пароля", () => {
    expect(Users.hooks?.beforeOperation).toEqual([canonicalAuthPath, checkStaffPassword]);
  });
});

describe("Users: пароль щонайменше 12 символів", () => {
  it.each(["create", "update", "resetPassword"])("%s з коротким паролем — ValidationError", (operation) => {
    expect(() => run(operation, { password: "short-pass" })).toThrow(ValidationError);
  });

  it.each(["create", "update", "resetPassword"])("%s з паролем від 12 символів — пропускає", (operation) => {
    const args = { data: { password: "a".repeat(12) } };
    expect(checkStaffPassword({ operation, args } as never)).toBe(args);
  });

  it("оновлення без пароля (ім'я, роль) — не перевіряється", () => {
    expect(() => run("update", { name: "Олена" })).not.toThrow();
  });

  it("вхід і відновлення за email — не перевіряються (там пароль не задається)", () => {
    expect(() => run("login", { password: "short" })).not.toThrow();
    expect(() => run("forgotPassword", { email: "a@b.c" })).not.toThrow();
  });
});

describe("Users: вхід і відновлення пароля лише за канонічним шляхом", () => {
  const call = (operation: string, pathname?: string) => {
    const args = { data: {} };
    return { args, result: () => canonicalAuthPath({ operation, args, req: { pathname, t: () => "" } } as never) };
  };

  it.each([
    ["login", "/api/users/LOGIN"],
    ["forgotPassword", "/api/Users/Forgot-Password"],
  ])("%s за %s — NotFound (proxy такий шлях не рахує)", (operation, pathname) => {
    expect(call(operation, pathname).result).toThrow(NotFound);
  });

  it.each([
    ["login", "/api/users/login"],
    ["forgotPassword", "/api/users/forgot-password/"],
    ["login", undefined], // Local API — шляху нема
    ["update", "/api/users/LOGIN"], // інші операції не зачіпає
  ])("%s за %s — пропускає", (operation, pathname) => {
    const { args, result } = call(operation, pathname);
    expect(result()).toBe(args);
  });
});
