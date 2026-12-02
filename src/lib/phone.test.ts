import { describe, expect, it } from "vitest";

import { formatPhoneInput, maskPhone, normalizePhone } from "./phone";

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
});

describe("maskPhone", () => {
  it("ховає середину номера", () => {
    expect(maskPhone("+380671234545")).toBe("+380 67 *** ** 45");
  });
});
