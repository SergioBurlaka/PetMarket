import { describe, expect, it } from "vitest";

import { startupChecks } from "./startupChecks";

const GOOD = {
  PAYLOAD_SECRET: "a".repeat(32),
  SITE_URL: "https://shop.example",
  SMTP_HOST: "smtp.example.com",
};

describe("startupChecks", () => {
  it("усе гаразд — без помилок і попереджень", () => {
    expect(startupChecks(GOOD)).toEqual({ errors: [], warnings: [] });
  });

  it("секрет коротший за 32 символи чи відсутній — помилка без значення секрету", () => {
    const short = "s3cr3t-value-31-characters-long";
    const { errors } = startupChecks({ ...GOOD, PAYLOAD_SECRET: short });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/PAYLOAD_SECRET/);
    expect(errors[0]).not.toContain(short);
    expect(startupChecks({ ...GOOD, PAYLOAD_SECRET: undefined }).errors).toHaveLength(1);
  });

  it("SITE_URL не https — помилка; ALLOW_INSECURE_SITE_URL=1 дозволяє", () => {
    expect(startupChecks({ ...GOOD, SITE_URL: "http://localhost" }).errors[0]).toMatch(/SITE_URL/);
    expect(startupChecks({ ...GOOD, SITE_URL: undefined }).errors[0]).toMatch(/SITE_URL/);
    expect(startupChecks({ ...GOOD, SITE_URL: "http://localhost", ALLOW_INSECURE_SITE_URL: "1" }).errors).toEqual([]);
    // Лише точне «1», не будь-яке значення
    expect(startupChecks({ ...GOOD, SITE_URL: "http://localhost", ALLOW_INSECURE_SITE_URL: "0" }).errors).toHaveLength(1);
  });

  it("без SMTP — лише попередження, старт не зупиняється", () => {
    const result = startupChecks({ ...GOOD, SMTP_HOST: "" });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toHaveLength(1);
  });
});
