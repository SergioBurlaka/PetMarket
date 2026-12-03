import { describe, expect, it } from "vitest";

import {
  buildSearchWhere,
  buildSkuIndex,
  cleanQuery,
  normalizeQuery,
  normalizeSku,
  queryTerms,
  queryTitle,
  searchStem,
  skuRedirect,
  stem,
} from "./search";

/** Чи знайде запит назву так, як це зробить ILIKE: кожна основа — підрядок назви в нижньому регістрі */
const finds = (query: string, title: string) => {
  const q = normalizeQuery(query);
  const haystack = title.toLowerCase();
  return q !== null && queryTerms(q).every((t) => haystack.includes(searchStem(t)));
};

describe("normalizeQuery", () => {
  it("обрізає пробіли, стискає їх і переводить у нижній регістр", () => {
    expect(normalizeQuery("  Корм   ДЛЯ\tкотів ")).toBe("корм для котів");
  });

  it("порожній чи лише з пробілів — null", () => {
    expect(normalizeQuery("")).toBeNull();
    expect(normalizeQuery("   ")).toBeNull();
    expect(normalizeQuery(null)).toBeNull();
    expect(normalizeQuery(undefined)).toBeNull();
  });

  it("прибирає шаблонні символи like: % _ \\ (лише вони — null)", () => {
    expect(normalizeQuery("50% знижка")).toBe("50 знижка");
    expect(normalizeQuery("pm_0001\\")).toBe("pm 0001");
    expect(normalizeQuery("%_%")).toBeNull();
  });

  it("усі апострофи — один", () => {
    expect(normalizeQuery("м’ячик")).toBe("м'ячик");
    expect(normalizeQuery("мʼячик")).toBe("м'ячик");
    expect(normalizeQuery("м`ячик")).toBe("м'ячик");
  });

  it("російські ё, ы, э — як українські", () => {
    expect(normalizeQuery("Ёжик сыр Энергия")).toBe("ежик сир енергия");
  });

  it("не довше 100 символів", () => {
    expect(normalizeQuery("а".repeat(150))).toHaveLength(100);
  });
});

describe("cleanQuery", () => {
  it("лишає регістр для показу, стискає пробіли, до 100 символів", () => {
    expect(cleanQuery("  Корм   для котів ")).toBe("Корм для котів");
    expect(cleanQuery("б".repeat(120))).toHaveLength(100);
  });

  it("порожній чи без змісту для пошуку — null", () => {
    expect(cleanQuery(" ")).toBeNull();
    expect(cleanQuery("%%")).toBeNull();
    expect(cleanQuery(undefined)).toBeNull();
  });

  it("зміст перевіряється після обрізання: слова за межею 100 символів не рахуються", () => {
    expect(cleanQuery(`${"%".repeat(100)}корм`)).toBeNull();
  });
});

describe("stem", () => {
  it.each([
    ["котів", "кот"],
    ["кота", "кот"],
    ["коти", "кот"],
    ["корму", "корм"],
    ["кормів", "корм"],
    ["наповнювачі", "наповнювач"],
    ["стерилізованих", "стерилізован"],
    ["сіно", "сін"],
    ["собаками", "собак"],
  ])("%s → %s", (word, expected) => {
    expect(stem(word)).toBe(expected);
  });

  it("коротке слово не обрізається до менш ніж 3 літер", () => {
    expect(stem("пес")).toBe("пес");
    expect(stem("корм")).toBe("корм");
  });

  it("числа й латиниця — без змін", () => {
    expect(stem("400")).toBe("400");
    expect(stem("pm-0001")).toBe("pm-0001");
    expect(stem("optimeal")).toBe("optimeal");
  });
});

describe("searchStem: словник синонімів після stem", () => {
  it.each([
    ["кіт", "кот"],
    ["кішка", "кот"],
    ["кішки", "кот"],
    ["киця", "кот"],
    ["котик", "кот"],
    ["котики", "кот"],
    ["пес", "собак"],
    ["песик", "собак"],
    ["песика", "собак"],
    ["цуценя", "цуцен"],
    ["цуценят", "цуцен"],
    ["кошеня", "кошен"],
    ["кошенят", "кошен"],
    ["папужка", "папуг"],
    ["папужки", "папуг"],
    ["хомяк", "хом'я"],
    ["хом'як", "хом'я"],
    ["хом'яка", "хом'я"],
  ])("%s → %s", (word, expected) => {
    expect(searchStem(word)).toBe(expected);
  });

  it("слова поза словником — як stem", () => {
    expect(searchStem("котів")).toBe("кот");
    expect(searchStem("корму")).toBe("корм");
    expect(searchStem("optimeal")).toBe("optimeal");
  });

  it.each([
    ["корм для кішки", "Сухий корм для стерилізованих котів"],
    ["кіт", "Іграшка-вудочка з пір'ям для котів"],
    ["шлейка для песика", "Шлейка для собак, розмір M"],
    ["корм цуценя", "Сухий корм для цуценят дрібних порід, 2 кг"],
    ["корм для кошеняти", "Сухий корм для кошенят, 400 г"],
    ["корм папужки", "Корм для хвилястих папуг з фруктами, 1 кг"],
    ["хом'як", "Корм для хом'ячків, 500 г"],
  ])("«%s» знаходить «%s»", (query, title) => {
    expect(finds(query, title)).toBe(true);
  });
});

describe("queryTerms", () => {
  it("без службових слів", () => {
    expect(queryTerms("корм для котів")).toEqual(["корм", "котів"]);
    expect(queryTerms("наповнювач без запаху та пилу")).toEqual(["наповнювач", "запаху", "пилу"]);
  });

  it("лише службові слова — шукаються вони, а не нічого", () => {
    expect(queryTerms("для")).toEqual(["для"]);
  });

  it("однолітерні слова відкидаються, якщо є довші", () => {
    expect(queryTerms("корм з куркою")).toEqual(["корм", "куркою"]);
    expect(queryTerms("я")).toEqual(["я"]);
  });

  it("не більше 6 слів, без повторів", () => {
    expect(queryTerms("корм корм а1 б2 в3 г4 д5 е6 є7")).toEqual(["корм", "а1", "б2", "в3", "г4", "д5"]);
  });

  it("числа й артикули — як є", () => {
    expect(queryTerms("pm-0004 400")).toEqual(["pm-0004", "400"]);
  });
});

describe("пошук за назвами з seed", () => {
  it.each([
    ["корм котів", "Сухий корм для дорослих котів, на вагу"],
    ["корм для кота", "Сухий корм для стерилізованих котів"],
    ["Кормів для котів", "Вологий корм для котів, пауч 85 г"],
    ["наповнювачі", "Деревний наповнювач, на вагу"],
    ["стерилізованих", "Сухий корм для стерилізованих котів"],
    ["сіно", "Сіно для гризунів, 500 г"],
    ["шампуні собакам", "Гіпоалергенний шампунь для собак"],
    ["лежанки", "Лежанка для котів і малих собак"],
    ["м’ячик", "Гумовий м'ячик для собак"],
    ["КОРМ ПАПУГИ", "Зерновий корм для папуг, 500 г"],
    ["ласощі з куркою", "Ласощі для котів, подушечки з куркою, 60 г"],
    ["хом'ячки", "Корм для хом'ячків, 500 г"],
  ])("«%s» знаходить «%s»", (query, title) => {
    expect(finds(query, title)).toBe(true);
  });

  it("усі слова мають знайтися: «корм котів» не знаходить корм для собак", () => {
    expect(finds("корм котів", "Сухий корм для собак середніх порід, на вагу")).toBe(false);
  });
});

describe("buildSearchWhere", () => {
  it("без слів — null", () => {
    expect(buildSearchWhere([])).toBeNull();
  });

  it("кожне слово: основа в назві чи бренді, слово цілком — в артикулах", () => {
    expect(buildSearchWhere(["котів", "pm-0004"])).toEqual({
      and: [
        {
          or: [
            { title: { like: "кот" } },
            { "brand.name": { like: "кот" } },
            { sku: { like: "котів" } },
            { "variants.sku": { like: "котів" } },
          ],
        },
        {
          or: [
            { title: { like: "pm-0004" } },
            { "brand.name": { like: "pm-0004" } },
            { sku: { like: "pm-0004" } },
            { "variants.sku": { like: "pm-0004" } },
          ],
        },
      ],
    });
  });
});

describe("buildSearchWhere: апостроф", () => {
  it("у назві й бренді — будь-який символ (' ’ ʼ у БД), в артикулі — як є", () => {
    expect(buildSearchWhere(["м'ячик"])).toEqual({
      and: [
        {
          or: [
            { title: { like: "м_ячик" } },
            { "brand.name": { like: "м_ячик" } },
            { sku: { like: "м'ячик" } },
            { "variants.sku": { like: "м'ячик" } },
          ],
        },
      ],
    });
  });
});

describe("queryTitle", () => {
  it("короткий — як є, довгий — 60 символів і «…»", () => {
    expect(queryTitle("корм")).toBe("корм");
    expect(queryTitle("а".repeat(60))).toBe("а".repeat(60));
    expect(queryTitle(`${"а".repeat(59)} бб`)).toBe(`${"а".repeat(59)}…`);
  });
});

describe("normalizeSku", () => {
  it("без регістру, пробілів і дефісів", () => {
    expect(normalizeSku("PM-0001")).toBe("pm0001");
    expect(normalizeSku(" pm 0001 ")).toBe("pm0001");
    expect(normalizeSku("pm0001")).toBe("pm0001");
    expect(normalizeSku("PM–0004–0400")).toBe("pm00040400");
  });

  it("порожній — null", () => {
    expect(normalizeSku(" - ")).toBeNull();
    expect(normalizeSku(null)).toBeNull();
  });
});

describe("індекс артикулів і redirect", () => {
  const index = buildSkuIndex([
    { slug: "dry-cat", sku: "PM-0001" },
    { slug: "sterilised", sku: "PM-0004", variants: [{ sku: "PM-0004-0400" }, { sku: "PM-0004-2000" }] },
    { slug: null, sku: "PM-0099" },
  ]);

  it("товар — на його сторінку, за будь-якого запису артикула", () => {
    expect(skuRedirect("PM-0001", index)).toBe("/product/dry-cat");
    expect(skuRedirect("pm 0001", index)).toBe("/product/dry-cat");
    expect(skuRedirect("pm0001", index)).toBe("/product/dry-cat");
  });

  it("фасування — з ?pack= і його справжнім артикулом", () => {
    expect(skuRedirect("pm-0004-2000", index)).toBe("/product/sterilised?pack=PM-0004-2000");
    expect(skuRedirect("PM-0004", index)).toBe("/product/sterilised");
  });

  it("не артикул чи частина артикула — null (звичайний пошук)", () => {
    expect(skuRedirect("корм", index)).toBeNull();
    expect(skuRedirect("PM-000", index)).toBeNull();
    expect(skuRedirect("PM-0099", index)).toBeNull();
  });
});
