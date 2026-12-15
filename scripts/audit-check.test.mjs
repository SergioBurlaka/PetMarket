import { describe, expect, it } from "vitest";

import { blockingAdvisories, evaluateAudit } from "./audit-check.mjs";

const advisory = (id, name, severity) => ({
  source: 1,
  name,
  severity,
  title: `${name} problem`,
  url: `https://github.com/advisories/${id}`,
});

const report = {
  vulnerabilities: {
    "happy-dom": { severity: "high", via: [advisory("GHSA-aaaa-bbbb-cccc", "happy-dom", "high")] },
    // Ланцюжок до пакета з advisory — не окрема вразливість
    "@lexical/headless": { severity: "high", via: ["happy-dom"] },
    esbuild: { severity: "moderate", via: [advisory("GHSA-mmmm-oooo-dddd", "esbuild", "moderate")] },
  },
};

describe("blockingAdvisories", () => {
  it("лише high/critical, без ланцюжків і moderate", () => {
    expect(blockingAdvisories(report).map((a) => a.id)).toEqual(["GHSA-aaaa-bbbb-cccc"]);
  });

  it("critical теж блокує", () => {
    const critical = { vulnerabilities: { x: { via: [advisory("GHSA-cccc-rrrr-tttt", "x", "critical")] } } };
    expect(blockingAdvisories(critical)).toHaveLength(1);
  });
});

describe("evaluateAudit", () => {
  const allow = [{ id: "GHSA-aaaa-bbbb-cccc", package: "happy-dom", reviewBy: "2027-01-31" }];

  it("advisory у винятках і дата не минула — CI зелений", () => {
    const { failures, allowedNow } = evaluateAudit(report, allow, "2026-12-15");
    expect(failures).toEqual([]);
    expect(allowedNow.map((a) => a.id)).toEqual(["GHSA-aaaa-bbbb-cccc"]);
  });

  it("дата перегляду в день перевірки ще діє, наступного дня — ні", () => {
    expect(evaluateAudit(report, allow, "2027-01-31").failures).toEqual([]);
    expect(evaluateAudit(report, allow, "2027-02-01").failures[0].why).toMatch(/прострочено/);
  });

  it("нова high-вразливість без винятку — CI червоний", () => {
    expect(evaluateAudit(report, [], "2026-12-15").failures[0]).toMatchObject({ id: "GHSA-aaaa-bbbb-cccc", why: "немає у винятках" });
  });

  it("виняток для іншої advisory того ж пакета не діє", () => {
    const other = [{ id: "GHSA-zzzz-zzzz-zzzz", package: "happy-dom", reviewBy: "2027-01-31" }];
    expect(evaluateAudit(report, other, "2026-12-15").failures).toHaveLength(1);
  });
});
