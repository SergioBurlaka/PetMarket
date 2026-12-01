import { describe, expect, it } from "vitest";

import { paginationItems, productsCount } from "./text";

describe("productsCount", () => {
  it("правильні форми слова «товар»", () => {
    const cases: [number, string][] = [
      [0, "0 товарів"],
      [1, "1 товар"],
      [2, "2 товари"],
      [4, "4 товари"],
      [5, "5 товарів"],
      [11, "11 товарів"],
      [12, "12 товарів"],
      [14, "14 товарів"],
      [21, "21 товар"],
      [22, "22 товари"],
      [68, "68 товарів"],
      [101, "101 товар"],
      [111, "111 товарів"],
    ];
    for (const [n, text] of cases) expect(productsCount(n)).toBe(text);
  });
});

describe("paginationItems", () => {
  it("одна сторінка — без пагінації", () => {
    expect(paginationItems(1, 1)).toEqual([]);
    expect(paginationItems(1, 0)).toEqual([]);
  });

  it("перша, остання, сусіди поточної й «…»", () => {
    expect(paginationItems(1, 6)).toEqual([1, 2, "gap", 6]);
    expect(paginationItems(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
    expect(paginationItems(10, 10)).toEqual([1, "gap", 9, 10]);
  });

  it("пропуск в одну сторінку — число, а не «…»", () => {
    expect(paginationItems(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(paginationItems(2, 3)).toEqual([1, 2, 3]);
  });
});
