import { describe, expect, it } from "vitest";

import { findViolations } from "./lint-design.mjs";

const texts = (path, source) => findViolations(path, source).map((v) => v.text);

describe("findViolations: класи в .tsx", () => {
  it("пропускає токени шкали", () => {
    const source = `<p className="text-xs sm:text-base md:text-4xl rounded-xl rounded-t-3xl rounded-full rounded-check text-navy text-[--x]" />`;
    expect(texts("a.tsx", source)).toEqual([]);
  });

  it("ловить довільні розміри шрифту й радіуси, з префіксами", () => {
    const source = `"text-[15px] sm:text-[2.5rem] text-[.8rem] md:text-[min(50px,17cqw)] rounded-[18px] sm:rounded-tl-[20px]"`;
    expect(texts("a.tsx", source)).toEqual([
      "text-[15px]",
      "text-[2.5rem]",
      "text-[.8rem]",
      "text-[min(50px,17cqw)]",
      "rounded-[18px]",
      "rounded-tl-[20px]",
    ]);
  });

  it("ловить класи, яких у шкалі нема", () => {
    expect(texts("a.ts", `"text-5xl text-2xs rounded-md rounded-lg rounded-b-sm rounded-4xl"`)).toEqual([
      "text-5xl",
      "text-2xs",
      "rounded-md",
      "rounded-lg",
      "rounded-b-sm",
      "rounded-4xl",
    ]);
  });

  it("не плутає з кольорами й іншими утилітами", () => {
    expect(texts("a.tsx", `"text-[#fff] text-pink-ink leading-[1.08] max-w-[400px] text-lg"`)).toEqual([]);
  });

  it("рядок з design-scale-ignore пропускається, номер рядка — з 1", () => {
    const source = `"text-[15px]" // design-scale-ignore\n"ok"\n"rounded-[10px]"`;
    expect(findViolations("a.tsx", source)).toEqual([
      { line: 3, text: "rounded-[10px]", why: expect.any(String) },
    ]);
  });
});

describe("findViolations: стилі", () => {
  it("пропускає змінні, 0 і визначення токенів", () => {
    const source = [
      "font-size: var(--text-base);",
      "border-radius: var(--mps-radius-xl);",
      "border-radius: 0;",
      "--text-xs: 0.75rem;",
      "--mps-text-sm: 14px;",
    ].join("\n");
    expect(texts("a.scss", source)).toEqual([]);
  });

  it("ловить числа в font-size і border-radius", () => {
    expect(texts("a.css", "font-size: 17px;\nborder-radius: 2px;\nfont-size: 1.1rem;\nborder-top-left-radius: 8px;")).toEqual([
      "font-size: 17px",
      "border-radius: 2px",
      "font-size: 1.1rem",
      "border-top-left-radius: 8px",
    ]);
  });

  it("правила стилів не застосовуються до коду і навпаки", () => {
    expect(texts("a.ts", "const css = `font-size: 16px`;")).toEqual([]);
    expect(texts("a.css", ".x { } /* text-[15px] */")).toEqual([]);
    expect(texts("a.md", "text-[15px]")).toEqual([]);
  });
});
