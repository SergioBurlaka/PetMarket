import type { PayloadRequest } from "payload";
import { describe, expect, it, vi } from "vitest";

import { RESET_TOTP_MESSAGES, resetStaffTotp } from "./staffTotpReset";

const MANAGER = { id: 7, email: "manager@example.test" };

function reqFor(user: Record<string, unknown> | null, target: typeof MANAGER | null = MANAGER) {
  const update = vi.fn().mockResolvedValue({});
  const deleteMany = vi.fn().mockResolvedValue(undefined);
  const req = {
    user,
    payload: {
      // payload-totp читає свої опції з config.custom.totp
      config: { custom: { totp: { pluginOptions: { collection: "users", forceSetup: true } } } },
      findByID: vi.fn().mockResolvedValue(target),
      update,
      db: { deleteMany },
    },
  } as unknown as PayloadRequest;
  return { req, update, deleteMany };
}

const verifiedAdmin = { id: 1, collection: "users", role: "admin", _strategy: "totp" };

describe("resetStaffTotp", () => {
  it("адмін після коду 2FA скидає секрет і лічильник кодів іншого користувача", async () => {
    const { req, update, deleteMany } = reqFor(verifiedAdmin);
    expect(await resetStaffTotp(req, "7")).toEqual({ status: 200, ok: true, message: RESET_TOTP_MESSAGES.done(MANAGER.email) });
    expect(update).toHaveBeenCalledWith({ collection: "users", id: 7, data: { totpSecret: null }, overrideAccess: true });
    expect(deleteMany).toHaveBeenCalledWith({ collection: "totp-attempts", where: { id: { equals: "7" } } });
  });

  it("менеджер — 403, нічого не змінюється", async () => {
    const { req, update } = reqFor({ ...verifiedAdmin, role: "manager" });
    expect((await resetStaffTotp(req, "7")).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it("адмін, що ще не ввів код у цій сесії, — 403", async () => {
    const { req, update } = reqFor({ ...verifiedAdmin, _strategy: "local-jwt", hasTotp: true });
    expect((await resetStaffTotp(req, "7")).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });

  it("анонім — 403", async () => {
    const { req } = reqFor(null);
    expect((await resetStaffTotp(req, "7")).status).toBe(403);
  });

  it("свою 2FA через адмінку не скинути — 400", async () => {
    const { req, update } = reqFor(verifiedAdmin);
    expect(await resetStaffTotp(req, "1")).toMatchObject({ status: 400, message: RESET_TOTP_MESSAGES.self });
    expect(update).not.toHaveBeenCalled();
  });

  it("неіснуючий користувач — 404, нічого не змінюється", async () => {
    const { req, update, deleteMany } = reqFor(verifiedAdmin, null);
    expect((await resetStaffTotp(req, "99")).status).toBe(404);
    expect(update).not.toHaveBeenCalled();
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
