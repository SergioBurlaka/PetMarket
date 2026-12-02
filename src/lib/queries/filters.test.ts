import { describe, expect, it } from "vitest";

import { HOME_HITS_WHERE, PUBLISHED, similarProductsWhere } from "./filters";

describe("similarProductsWhere", () => {
  it("опубліковані з категорій, без поточного, для тих самих тварин", () => {
    expect(similarProductsWhere([4, 5], 7, [2])).toEqual({
      and: [PUBLISHED, { category: { in: [4, 5] } }, { id: { not_equals: 7 } }, { animals: { in: [2] } }],
    });
  });

  it("товар без тварин — без фільтра за твариною", () => {
    expect(similarProductsWhere([4], 7, []).and).toHaveLength(3);
  });
});

describe("HOME_HITS_WHERE", () => {
  it("вимагає статус published — чернетка не потрапляє на головну", () => {
    expect(HOME_HITS_WHERE.and).toContainEqual(PUBLISHED);
    expect(PUBLISHED).toEqual({ status: { equals: "published" } });
  });

  it("відбирає лише товари з бейджем «Хіт»", () => {
    expect(HOME_HITS_WHERE.and).toContainEqual({ badges: { contains: "hit" } });
  });
});
