import { describe, expect, it } from "vitest";

import { formatPrice, formatUah } from "./format";

// Пробіл-роздільник тисяч у uk-UA — нерозривний; порівнюємо без нього
const plain = (s: string) => s.replace(/\s/g, " ");

describe("formatUah / formatPrice", () => {
  it("цілі гривні — без копійок", () => {
    expect(formatUah(68900)).toBe("689");
    expect(plain(formatPrice(289000))).toBe("2 890 ₴");
  });

  it("дробові — завжди два знаки після коми", () => {
    expect(formatUah(10950)).toBe("109,50");
    expect(formatUah(16425)).toBe("164,25");
    expect(formatUah(5)).toBe("0,05");
  });

  it("на вагу — «₴/кг»", () => {
    expect(formatPrice(21900, "kg")).toBe("219 ₴/кг");
  });
});
