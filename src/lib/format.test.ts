import { describe, expect, it } from "vitest";

import { bindUnits, formatPrice, formatUah } from "./format";

const NBSP = " ";

describe("bindUnits", () => {
  it("число й одиниця — через нерозривний пробіл", () => {
    expect(bindUnits("Сухий корм для кошенят, 400 г")).toBe(`Сухий корм для кошенят, 400${NBSP}г`);
    expect(bindUnits("Корм для котів, 1,5 кг")).toBe(`Корм для котів, 1,5${NBSP}кг`);
    expect(bindUnits("Наповнювач 3,8 л, пауч 85  мл")).toBe(`Наповнювач 3,8${NBSP}л, пауч 85${NBSP}мл`);
  });

  it("розміри й штуки", () => {
    expect(bindUnits("Клітка для гризунів, 60 см")).toBe(`Клітка для гризунів, 60${NBSP}см`);
    expect(bindUnits("Повідець 2 м, 10 шт")).toBe(`Повідець 2${NBSP}м, 10${NBSP}шт`);
    expect(bindUnits("Корм 2 мисочки")).toBe("Корм 2 мисочки");
  });

  it("одиниця в кінці рядка, перед дужкою чи комою", () => {
    expect(bindUnits("Корм 10 кг")).toBe(`Корм 10${NBSP}кг`);
    expect(bindUnits("Корм (2 кг), сухий")).toBe(`Корм (2${NBSP}кг), сухий`);
  });

  it("не чіпає слова, що лише починаються як одиниця, і текст без чисел", () => {
    expect(bindUnits("Шлейка для собак, розмір M")).toBe("Шлейка для собак, розмір M");
    expect(bindUnits("Корм 5 гранул")).toBe("Корм 5 гранул");
    expect(bindUnits("Ласощі 2 лососеві")).toBe("Ласощі 2 лососеві");
  });
});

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
