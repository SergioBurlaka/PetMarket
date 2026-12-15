import { describe, expect, it } from "vitest";

import { formatPhone, formatPhoneInput, maskPhone, normalizePhone, PHONE_PREFIX } from "./phone";

describe("normalizePhone", () => {
  it("різні записи — до +380XXXXXXXXX", () => {
    expect(normalizePhone("+380 67 123 45 67")).toBe("+380671234567");
    expect(normalizePhone("067 123-45-67")).toBe("+380671234567");
    expect(normalizePhone("+38 (067) 123 45 67")).toBe("+380671234567");
  });

  it("неповний чи чужий номер — null", () => {
    expect(normalizePhone("+380 67 12")).toBeNull();
    expect(normalizePhone("+48 123 456 789")).toBeNull();
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone(null)).toBeNull();
  });
});

describe("formatPhoneInput", () => {
  it("групує цифри за маскою", () => {
    expect(formatPhoneInput("+380 6")).toBe("+380 6");
    expect(formatPhoneInput("+380671")).toBe("+380 67 1");
    expect(formatPhoneInput("+380671234567")).toBe("+380 67 123 45 67");
  });

  it("вставлений номер з нулем і зайві цифри", () => {
    expect(formatPhoneInput("0671234567")).toBe("+380 67 123 45 67");
    expect(formatPhoneInput("+38067123456799")).toBe("+380 67 123 45 67");
  });

  it("стертий префікс повертається порожнім", () => {
    expect(formatPhoneInput("")).toBe("+380 ");
    expect(formatPhoneInput("+38")).toBe("+380 ");
  });

  // Набір по одному символу: поле стартує з префікса, кожен крок — попереднє значення + символ
  const typeInto = (text: string) => [...text].reduce((value, ch) => formatPhoneInput(value + ch), PHONE_PREFIX);

  it("посимвольне введення з нулем, без нуля і з кодом країни ще раз", () => {
    expect(typeInto("0671234567")).toBe("+380 67 123 45 67");
    expect(typeInto("671234567")).toBe("+380 67 123 45 67");
    expect(typeInto("380671234567")).toBe("+380 67 123 45 67");
  });

  it("вставка в поле, де вже стоїть префікс", () => {
    expect(formatPhoneInput("+380 0671234567")).toBe("+380 67 123 45 67");
    expect(formatPhoneInput("+380 +380671234567")).toBe("+380 67 123 45 67");
    expect(formatPhoneInput("+380 380671234567")).toBe("+380 67 123 45 67");
  });

  it("стирання по одному символу — без залипань і стрибків", () => {
    const steps: string[] = [];
    let value = "+380 67 1";
    while (value !== PHONE_PREFIX) {
      value = formatPhoneInput(value.slice(0, -1));
      steps.push(value);
    }
    expect(steps).toEqual(["+380 67", "+380 6", "+380 "]);
    expect(formatPhoneInput("+380")).toBe("+380 ");
  });
});

describe("maskPhone", () => {
  it("ховає середину номера", () => {
    expect(maskPhone("+380671234545")).toBe("+380 67 *** ** 45");
  });
});

describe("formatPhone", () => {
  it("будь-який запис українського номера → «+380 96 179 33 26»", () => {
    for (const input of ["+380961793326", "0961793326", "+38 (096) 179-33-26", " 380 96 179 33 26 "]) {
      expect(formatPhone(input)).toBe("+380 96 179 33 26");
    }
  });

  it("не номер чи порожньо — null", () => {
    expect(formatPhone("12345")).toBeNull();
    expect(formatPhone("")).toBeNull();
    expect(formatPhone(null)).toBeNull();
  });
});
