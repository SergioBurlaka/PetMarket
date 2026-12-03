// Доступи колекції pages: функції доступу з конфігу, з тими ж аргументами, що дає їм Payload.
// Те саме через справжній API (менеджер не створює й не видаляє) перевіряє tester на dev-сервері.
import type { Access, AccessArgs } from "payload";
import { describe, expect, it } from "vitest";

import { Pages } from "./Pages";

const anonymous = null;
const manager = { id: 2, role: "manager" };
const admin = { id: 1, role: "admin" };

const can = (operation: "read" | "create" | "update" | "delete", user: object | null) =>
  (Pages.access?.[operation] as Access)({ req: { user } } as unknown as AccessArgs);

describe("доступи pages", () => {
  it("анонім читає, але не змінює, не створює й не видаляє", () => {
    expect(can("read", anonymous)).toBe(true);
    expect(can("update", anonymous)).toBe(false);
    expect(can("create", anonymous)).toBe(false);
    expect(can("delete", anonymous)).toBe(false);
  });

  it("менеджер редагує, але не створює шосту сторінку й не видаляє", () => {
    expect(can("update", manager)).toBe(true);
    expect(can("create", manager)).toBe(false);
    expect(can("delete", manager)).toBe(false);
  });

  it("адміністратор може все", () => {
    for (const operation of ["read", "create", "update", "delete"] as const) expect(can(operation, admin)).toBe(true);
  });

  it("slug — select з п'яти сторінок, унікальний і обов'язковий", () => {
    const slug = Pages.fields.find((f) => "name" in f && f.name === "slug");
    expect(slug).toMatchObject({ type: "select", unique: true, required: true });
    expect((slug as { options: { value: string }[] }).options.map((o) => o.value)).toEqual(["delivery", "about", "returns", "privacy", "terms"]);
  });
});
