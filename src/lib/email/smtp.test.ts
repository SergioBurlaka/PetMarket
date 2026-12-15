import { describe, expect, it } from "vitest";

import { parseMailFrom, smtpSettingsFrom } from "./smtp";

describe("smtpSettingsFrom", () => {
  it("SMTP_HOST порожній — пошта не налаштована (без адаптера, не Ethereal)", () => {
    expect(smtpSettingsFrom({})).toBeNull();
    expect(smtpSettingsFrom({ SMTP_HOST: "  ", MAIL_FROM: "a@b.c" })).toBeNull();
  });

  it("Mailpit у dev: без логіна, порт 1025", () => {
    expect(smtpSettingsFrom({ SMTP_HOST: "localhost", SMTP_PORT: "1025", MAIL_FROM: "My Pets Shop <no-reply@localhost>" })).toEqual({
      host: "localhost",
      port: 1025,
      secure: false,
      auth: undefined,
      fromName: "My Pets Shop",
      fromAddress: "no-reply@localhost",
    });
  });

  it("провайдер: логін, secure, порт за замовчуванням", () => {
    const settings = smtpSettingsFrom({
      SMTP_HOST: "smtp.example.com",
      SMTP_SECURE: "true",
      SMTP_USER: "user",
      SMTP_PASS: "pass",
      MAIL_FROM: "no-reply@shop.example",
    });
    expect(settings).toMatchObject({ port: 465, secure: true, auth: { user: "user", pass: "pass" }, fromName: "My Pets Shop" });
    expect(smtpSettingsFrom({ SMTP_HOST: "h", MAIL_FROM: "a@b.c" })?.port).toBe(587);
  });

  it("SMTP_HOST є, а MAIL_FROM нема — помилка налаштувань", () => {
    expect(() => smtpSettingsFrom({ SMTP_HOST: "h" })).toThrow(/MAIL_FROM/);
    expect(() => smtpSettingsFrom({ SMTP_HOST: "h", MAIL_FROM: "не адреса" })).toThrow(/MAIL_FROM/);
  });
});

describe("parseMailFrom", () => {
  it("ім'я в лапках і без, лише адреса", () => {
    expect(parseMailFrom('"Магазин" <a@b.c>')).toEqual({ name: "Магазин", address: "a@b.c" });
    expect(parseMailFrom("My Pets Shop <a@b.c>")).toEqual({ name: "My Pets Shop", address: "a@b.c" });
    expect(parseMailFrom("<a@b.c>")).toEqual({ name: "My Pets Shop", address: "a@b.c" });
    expect(parseMailFrom(undefined)).toBeNull();
  });
});
