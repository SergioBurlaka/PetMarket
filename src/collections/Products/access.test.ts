import type { AccessArgs } from "payload";
import { describe, expect, it } from "vitest";

import { publishedOrStaff } from "./index";

const PUBLISHED_ONLY = { status: { equals: "published" } };

// Мінімальний req: payload-totp читає свої опції з config.custom.totp
const argsFor = (user: Record<string, unknown> | null) =>
  ({
    req: {
      user,
      payload: { config: { custom: { totp: { pluginOptions: { collection: "users", forceSetup: true } } } } },
    },
  }) as unknown as AccessArgs;

describe("products read (publishedOrStaff)", () => {
  it("анонім — лише опубліковані", async () => {
    expect(await publishedOrStaff(argsFor(null))).toEqual(PUBLISHED_ONLY);
  });

  it("персонал після коду 2FA — усі товари, включно з чернетками", async () => {
    expect(await publishedOrStaff(argsFor({ id: 1, collection: "users", _strategy: "totp" }))).toBe(true);
  });

  it("персонал, що ще не ввів код, — лише опубліковані, як відвідувач", async () => {
    expect(await publishedOrStaff(argsFor({ id: 1, collection: "users", _strategy: "local-jwt", hasTotp: true }))).toEqual(
      PUBLISHED_ONLY,
    );
  });

  it("персонал без налаштованої 2FA — лише опубліковані (налаштування обов'язкове)", async () => {
    expect(await publishedOrStaff(argsFor({ id: 1, collection: "users", _strategy: "local-jwt", hasTotp: false }))).toEqual(
      PUBLISHED_ONLY,
    );
  });
});
