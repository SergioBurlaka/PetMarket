import { describe, expect, it } from "vitest";

import { resetStaffTotp } from "./staff-reset-2fa.mjs";

// Фейковий pg-клієнт: записує запити, UPDATE повертає задані рядки
function fakeClient(updatedRows, failOn) {
  const calls = [];
  return {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      if (failOn && sql.startsWith(failOn)) throw new Error("db down");
      if (sql.startsWith("UPDATE")) return { rows: updatedRows };
      return { rows: [] };
    },
  };
}

describe("resetStaffTotp (CLI)", () => {
  it("обнуляє секрет і лічильник кодів одного користувача в одній транзакції", async () => {
    const client = fakeClient([{ id: 7, email: "admin@example.test" }]);
    expect(await resetStaffTotp(client, "Admin@Example.test")).toBe("admin@example.test");
    expect(client.calls.map((c) => c.sql.split(" ")[0])).toEqual(["BEGIN", "UPDATE", "DELETE", "COMMIT"]);
    expect(client.calls[1].sql).toContain("SET totp_secret = NULL WHERE lower(email) = lower($1)");
    expect(client.calls[2]).toEqual({ sql: "DELETE FROM totp_attempts WHERE id = $1", params: ["7"] });
  });

  it("email лише параметром — не потрапляє в текст SQL", async () => {
    const client = fakeClient([]);
    const evil = "x' OR '1'='1";
    await resetStaffTotp(client, evil);
    expect(client.calls[1].params).toEqual([evil]);
    expect(client.calls.every((c) => !c.sql.includes(evil))).toBe(true);
  });

  it("email не знайдено — ROLLBACK, null, лічильник не чіпається", async () => {
    const client = fakeClient([]);
    expect(await resetStaffTotp(client, "nobody@example.test")).toBeNull();
    expect(client.calls.map((c) => c.sql.split(" ")[0])).toEqual(["BEGIN", "UPDATE", "ROLLBACK"]);
  });

  it("помилка БД — ROLLBACK і помилка далі", async () => {
    const client = fakeClient([{ id: 7, email: "a@example.test" }], "DELETE");
    await expect(resetStaffTotp(client, "a@example.test")).rejects.toThrow("db down");
    expect(client.calls.at(-1).sql).toBe("ROLLBACK");
  });
});
