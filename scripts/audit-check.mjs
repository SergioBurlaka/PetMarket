// Перевірка вразливостей продакшн-залежностей для CI: npm audit --omit=dev, падає на high і critical.
// Виняток — лише конкретні advisory зі scripts/audit-allowlist.json, кожна з датою перегляду (reviewBy):
// після неї виняток не діє і CI знову червоний — тож виняток не забудеться. Рівень аудиту глобально
// не знижуємо. Запуск: npm run audit:prod

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BLOCKING = new Set(["high", "critical"]);

/**
 * Advisory з рівнем high/critical зі звіту `npm audit --json` (auditReportVersion 2).
 * Ланцюжки «пакет → залежний пакет» (via-рядки) пропускаємо: advisory сидить у кінцевому пакеті.
 */
export function blockingAdvisories(report) {
  const found = new Map();
  for (const vulnerability of Object.values(report.vulnerabilities ?? {})) {
    for (const via of vulnerability.via ?? []) {
      if (typeof via !== "object" || !BLOCKING.has(via.severity)) continue;
      const id = /GHSA-[\w-]+/.exec(via.url ?? "")?.[0] ?? String(via.source);
      found.set(id, { id, package: via.name, severity: via.severity, title: via.title });
    }
  }
  return [...found.values()];
}

/** Які advisory блокують CI: не в списку винятків або виняток прострочений (`today` — YYYY-MM-DD) */
export function evaluateAudit(report, allowlist, today) {
  const allowed = new Map(allowlist.map((entry) => [entry.id, entry]));
  const failures = [];
  const allowedNow = [];
  for (const advisory of blockingAdvisories(report)) {
    const entry = allowed.get(advisory.id);
    if (!entry) failures.push({ ...advisory, why: "немає у винятках" });
    else if (entry.reviewBy < today) failures.push({ ...advisory, why: `виняток прострочено (${entry.reviewBy}) — переглянути` });
    else allowedNow.push({ ...advisory, reviewBy: entry.reviewBy });
  }
  return { failures, allowedNow };
}

function main() {
  let output;
  try {
    output = execFileSync("npm", ["audit", "--omit=dev", "--json"], { encoding: "utf8", shell: process.platform === "win32" });
  } catch (error) {
    // npm audit завершується з кодом 1, коли щось знайдено — звіт усе одно в stdout
    output = error.stdout;
  }
  const report = JSON.parse(output);
  const allowlist = JSON.parse(readFileSync(new URL("./audit-allowlist.json", import.meta.url), "utf8"));
  const today = new Date().toISOString().slice(0, 10);
  const { failures, allowedNow } = evaluateAudit(report, allowlist, today);

  for (const a of allowedNow) console.log(`виняток до ${a.reviewBy}: ${a.id} ${a.package} (${a.severity}) — ${a.title}`);
  if (failures.length > 0) {
    for (const f of failures) console.error(`ПОМИЛКА: ${f.id} ${f.package} (${f.severity}) — ${f.title}: ${f.why}`);
    process.exit(1);
  }
  console.log("npm audit: вразливостей high/critical без винятку нема");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
