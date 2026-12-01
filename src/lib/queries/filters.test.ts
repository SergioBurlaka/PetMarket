import { describe, expect, it } from "vitest";

import { HOME_HITS_WHERE, PUBLISHED } from "./filters";

describe("HOME_HITS_WHERE", () => {
  it("вимагає статус published — чернетка не потрапляє на головну", () => {
    expect(HOME_HITS_WHERE.and).toContainEqual(PUBLISHED);
    expect(PUBLISHED).toEqual({ status: { equals: "published" } });
  });

  it("відбирає лише товари з бейджем «Хіт»", () => {
    expect(HOME_HITS_WHERE.and).toContainEqual({ badges: { contains: "hit" } });
  });
});
