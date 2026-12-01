import { describe, expect, it } from "vitest";

import { kopiykyToUah, uahToKopiyky } from "./money";

describe("uahToKopiyky", () => {
  it("переводить гривні в цілі копійки", () => {
    expect(uahToKopiyky(129.5)).toBe(12950);
    expect(uahToKopiyky(0)).toBe(0);
    expect(uahToKopiyky(1)).toBe(100);
  });

  it("не тягне похибку float у копійки", () => {
    // 0.29 * 100 === 28.999999999999996
    expect(uahToKopiyky(0.29)).toBe(29);
    expect(uahToKopiyky(0.1 + 0.2)).toBe(30);
    expect(uahToKopiyky(1.005)).toBe(100);
  });

  it("округлює частки копійки", () => {
    expect(uahToKopiyky(0.295)).toBe(30);
    expect(uahToKopiyky(0.294)).toBe(29);
  });

  it("повертає 0, а не -0, для малих від'ємних сум", () => {
    expect(Object.is(uahToKopiyky(-0.001), 0)).toBe(true);
  });

  it("відкидає NaN і нескінченність", () => {
    expect(() => uahToKopiyky(Number.NaN)).toThrow(RangeError);
    expect(() => uahToKopiyky(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("kopiykyToUah", () => {
  it("переводить копійки в гривні", () => {
    expect(kopiykyToUah(12950)).toBe(129.5);
    expect(kopiykyToUah(0)).toBe(0);
    expect(kopiykyToUah(1)).toBe(0.01);
  });

  it("відкидає дробові копійки", () => {
    expect(() => kopiykyToUah(12.5)).toThrow(RangeError);
  });

  it("туди й назад дає те саме число", () => {
    for (const k of [0, 1, 99, 12950, 999999]) {
      expect(uahToKopiyky(kopiykyToUah(k))).toBe(k);
    }
  });
});
