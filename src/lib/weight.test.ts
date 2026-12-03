import { describe, expect, it } from "vitest";

import {
  formatUnitPrice,
  formatWeight,
  MAX_GRAMS,
  maxWeight,
  minWeight,
  normalizeGrams,
  parseGrams,
  quickWeights,
  startWeight,
  unitPriceKopiyky,
  weightTotalKopiyky,
} from "./weight";

const rules = { minGrams: 100, stepGrams: 10 };

describe("normalizeGrams", () => {
  it("округлює до найближчого кратного кроку", () => {
    expect(normalizeGrams(750, rules)).toBe(750);
    expect(normalizeGrams(754, rules)).toBe(750);
    expect(normalizeGrams(755, rules)).toBe(760);
    expect(normalizeGrams(1234, { minGrams: 100, stepGrams: 50 })).toBe(1250);
  });

  it("обмежує мінімумом і MAX_GRAMS", () => {
    expect(normalizeGrams(30, rules)).toBe(100);
    expect(normalizeGrams(0, rules)).toBe(100);
    expect(normalizeGrams(25_000, rules)).toBe(MAX_GRAMS);
  });

  it("максимум вирівнюється до кроку вниз", () => {
    expect(maxWeight(rules)).toBe(MAX_GRAMS);
    expect(maxWeight({ minGrams: 100, stepGrams: 300 })).toBe(9900);
  });

  it("мінімум, не кратний кроку, вирівнюється вгору", () => {
    expect(minWeight({ minGrams: 105, stepGrams: 10 })).toBe(110);
    expect(normalizeGrams(100, { minGrams: 105, stepGrams: 10 })).toBe(110);
  });

  it("не число — мінімум", () => {
    expect(normalizeGrams(Number.NaN, rules)).toBe(100);
  });
});

describe("startWeight", () => {
  it("стартова вага — мінімум товару: 50 г за замовчуванням", () => {
    expect(startWeight({ minGrams: 50, stepGrams: 10 })).toBe(50);
  });

  it("мінімум товару більший за 50 — старт дорівнює йому, а не 500 г", () => {
    expect(startWeight({ minGrams: 200, stepGrams: 10 })).toBe(200);
    expect(startWeight({ minGrams: 1000, stepGrams: 10 })).toBe(1000);
  });

  it("мінімум, не кратний кроку, — вирівняний вгору, як і в полі", () => {
    expect(startWeight({ minGrams: 55, stepGrams: 10 })).toBe(60);
  });
});

describe("parseGrams", () => {
  it("лише цифри", () => {
    expect(parseGrams("750")).toBe(750);
    expect(parseGrams(" 1 250 ")).toBe(1250);
    expect(parseGrams("")).toBeNull();
    expect(parseGrams("7,5")).toBeNull();
    expect(parseGrams("abc")).toBeNull();
  });
});

describe("formatWeight", () => {
  it("грами й кілограми без зайвих нулів", () => {
    expect(formatWeight(750)).toBe("750 г");
    expect(formatWeight(1000)).toBe("1 кг");
    expect(formatWeight(1250)).toBe("1,25 кг");
    expect(formatWeight(2500)).toBe("2,5 кг");
    expect(formatWeight(1010)).toBe("1,01 кг");
  });
});

describe("quickWeights", () => {
  it("лише не менші за мінімум і кратні кроку", () => {
    expect(quickWeights(rules)).toEqual([300, 500, 1000, 2000]);
    expect(quickWeights({ minGrams: 500, stepGrams: 10 })).toEqual([500, 1000, 2000]);
    expect(quickWeights({ minGrams: 100, stepGrams: 400 })).toEqual([2000]);
  });
});

describe("weightTotalKopiyky", () => {
  it("ціна за кг × грами, до копійки", () => {
    expect(weightTotalKopiyky(21900, 500)).toBe(10950);
    expect(weightTotalKopiyky(21900, 750)).toBe(16425);
  });

  it("округлення половини копійки — вгору", () => {
    // 18 950 × 330 / 1000 = 6253,5
    expect(weightTotalKopiyky(18950, 330)).toBe(6254);
    // 18 900 × 10 / 1000 = 189
    expect(weightTotalKopiyky(18900, 10)).toBe(189);
  });
});

describe("unitPriceKopiyky", () => {
  it("грами — за кг, мілілітри — за л", () => {
    expect(unitPriceKopiyky(68900, 2000, "g")).toEqual({ kopiyky: 34450, per: "кг" });
    expect(unitPriceKopiyky(24900, 3800, "ml")).toEqual({ kopiyky: 6553, per: "л" });
  });

  it("без обсягу — null", () => {
    expect(unitPriceKopiyky(68900, null, "g")).toBeNull();
    expect(unitPriceKopiyky(68900, 0, "g")).toBeNull();
  });

  it("текст", () => {
    expect(formatUnitPrice({ kopiyky: 34450, per: "кг" })).toBe("344,50 ₴ за кг");
  });
});
