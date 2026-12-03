import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { parsePagesDraft } from "./pagesDraft";

const SAMPLE = `# Чернетки

> Загальна нотатка до файлу

---

## slug: returns

- title: Повернення товару
- intro: Як обміняти товар.
- seoDescription: Умови обміну.

> Чернетка. Перевірити з юристом.

### Товар належної якості

Перший рядок абзацу
і його продовження.

- пункт один;
- пункт два,
  перенесений.

#### Деталі

1. Крок один.
2. Крок два.

---

## slug: about

- title: Про нас

Текст без підзаголовка.
`;

describe("parsePagesDraft", () => {
  const [returns, about] = parsePagesDraft(SAMPLE);

  it("поля сторінки з мета-рядків", () => {
    expect(returns).toMatchObject({ slug: "returns", title: "Повернення товару", intro: "Як обміняти товар.", seoDescription: "Умови обміну." });
    expect(about).toMatchObject({ slug: "about", title: "Про нас", intro: null, seoDescription: null });
  });

  it("цитати-нотатки й роздільники не потрапляють у текст", () => {
    expect(returns.markdown).not.toContain("Чернетка");
    expect(returns.markdown).not.toContain("---");
  });

  it("заголовки на рівень вище: ### → H2, #### → H3", () => {
    expect(returns.markdown).toContain("## Товар належної якості");
    expect(returns.markdown).toContain("### Деталі");
    expect(returns.markdown).not.toContain("####");
  });

  it("перенесені рядки абзацу й пункту склеюються, списки лишаються списками", () => {
    expect(returns.markdown).toBe(
      [
        "## Товар належної якості",
        "",
        "Перший рядок абзацу і його продовження.",
        "",
        "- пункт один;",
        "- пункт два, перенесений.",
        "",
        "### Деталі",
        "",
        "1. Крок один.",
        "2. Крок два.",
      ].join("\n"),
    );
    expect(about.markdown).toBe("Текст без підзаголовка.");
  });

  it("невідомий slug — помилка", () => {
    expect(() => parsePagesDraft("## slug: faq\n\n- title: FAQ\n")).toThrow("невідомий slug «faq»");
  });

  it("справжня чернетка: п'ять сторінок із заголовками й без нотаток", () => {
    const source = readFileSync(path.resolve(__dirname, "../../docs/content/pages-draft.md"), "utf8");
    const pages = parsePagesDraft(source);
    expect(pages.map((p) => p.slug)).toEqual(["delivery", "about", "returns", "privacy", "terms"]);
    for (const page of pages) {
      expect(page.markdown).not.toMatch(/^>/m);
      expect(page.seoDescription?.length ?? 0).toBeLessThanOrEqual(160);
    }
  });
});
