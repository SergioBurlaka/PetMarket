import { describe, expect, it } from "vitest";

import { formatPhone, formatPhoneInput, maskPhone, normalizePhone, PHONE_PREFIX, phoneCaretAfterFormat } from "./phone";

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

  it("правка першої цифри не губить нуль за нею", () => {
    // «+380 5|0 123 45 67» → стерли «5»: нуль — частина номера, а не зайвий префікс
    expect(formatPhoneInput("+380 0 123 45 67")).toBe("+380 01 234 56 7");
    expect(formatPhoneInput("+380 00 123 45 6")).toBe("+380 00 123 45 6");
  });
});

describe("phoneCaretAfterFormat", () => {
  // raw — значення поля після правки, caret — де курсор у raw; результат — позиція у formatPhoneInput(raw)
  it("курсор у кінці лишається в кінці", () => {
    expect(phoneCaretAfterFormat("+380 67 1234", 12)).toBe("+380 67 123 4".length);
    expect(phoneCaretAfterFormat("+380 671", 8)).toBe("+380 67 1".length);
  });

  it("цифра, вставлена посередині, — курсор одразу після неї", () => {
    // «+380 67 1|23 45 67» + «9» → «+380 67 19|2 34 56»
    expect(phoneCaretAfterFormat("+380 67 1923 45 67", 10)).toBe(10);
    // «+380 67| 123 45 67» + «9» → «+380 67 9|12 34 56»: курсор переходить через пробіл
    expect(phoneCaretAfterFormat("+380 679 123 45 67", 8)).toBe(9);
  });

  it("Backspace посередині — курсор на місці стертої цифри", () => {
    // «+380 67 12|3 45 67» → стерли «2»
    expect(phoneCaretAfterFormat("+380 67 13 45 67", 9)).toBe(9);
  });

  it("Backspace на пробілі між групами — курсор перед пробілом, без залипання", () => {
    // «+380 67 |123 45 67» → стерли пробіл
    expect(phoneCaretAfterFormat("+380 67123 45 67", 7)).toBe(7);
  });

  it("курсор не стає в префікс «+380 »", () => {
    expect(phoneCaretAfterFormat("+380 67 123 45 67", 2)).toBe(5);
    // нуль, набраний на початку номера, відкидається — курсор одразу після префікса
    expect(phoneCaretAfterFormat("+380 067 123 45 67", 6)).toBe(5);
  });

  it("правка першої цифри — курсор перед нулем, що лишився", () => {
    // «+380 5|0 123 45 67» → стерли «5» → «+380 |01 234 56 7»
    expect(phoneCaretAfterFormat("+380 0 123 45 67", 5)).toBe(5);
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
