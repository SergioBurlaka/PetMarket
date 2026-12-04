import { describe, expect, it } from "vitest";

import {
  favoritesBadge,
  insertFavoriteAt,
  MAX_FAVORITES,
  parseFavoriteIds,
  parseFavorites,
  reconcileFavorites,
  toggleFavorite,
} from "./favorites";

describe("parseFavorites", () => {
  it("лише рядки, без дублікатів", () => {
    expect(parseFavorites('["1","2","1",3,"",null]')).toEqual(["1", "2"]);
  });

  it("пошкоджене — порожньо", () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites("{oops")).toEqual([]);
    expect(parseFavorites('{"a":1}')).toEqual([]);
  });
});

describe("toggleFavorite", () => {
  it("додає й прибирає", () => {
    expect(toggleFavorite(["1"], "2")).toEqual(["1", "2"]);
    expect(toggleFavorite(["1", "2"], "1")).toEqual(["2"]);
  });

  it("не більше MAX_FAVORITES — найстаріше випадає", () => {
    const full = Array.from({ length: MAX_FAVORITES }, (_, i) => String(i));
    const next = toggleFavorite(full, "new");
    expect(next).toHaveLength(MAX_FAVORITES);
    expect(next[0]).toBe("1");
    expect(next.at(-1)).toBe("new");
  });
});

describe("insertFavoriteAt", () => {
  it("повертає на те саме місце", () => {
    expect(insertFavoriteAt(["1", "3"], "2", 1)).toEqual(["1", "2", "3"]);
    expect(insertFavoriteAt(["2", "3"], "1", 0)).toEqual(["1", "2", "3"]);
  });

  it("index поза межами — у кінець; уже в списку — без змін", () => {
    expect(insertFavoriteAt(["1"], "2", 5)).toEqual(["1", "2"]);
    expect(insertFavoriteAt(["1", "2"], "2", 0)).toEqual(["1", "2"]);
  });
});

describe("reconcileFavorites", () => {
  it("усі є — усі лишаються, найновіші першими", () => {
    expect(reconcileFavorites(["1", "2", "3"], ["3", "1", "2"])).toEqual({ keep: ["3", "2", "1"], removed: [] });
  });

  it("частина зникла — прибрані окремо, порядок зберігається", () => {
    expect(reconcileFavorites(["1", "2", "3", "4"], ["1", "4"])).toEqual({ keep: ["4", "1"], removed: ["3", "2"] });
  });

  it("усі зникли", () => {
    expect(reconcileFavorites(["1", "2"], [])).toEqual({ keep: [], removed: ["2", "1"] });
  });

  it("порожній список", () => {
    expect(reconcileFavorites([], ["1"])).toEqual({ keep: [], removed: [] });
  });
});

describe("favoritesBadge", () => {
  it("0 — лічильника нема; 1, 5 — як є; понад 99 — «99+»", () => {
    expect(favoritesBadge(0)).toBeNull();
    expect(favoritesBadge(1)).toBe("1");
    expect(favoritesBadge(5)).toBe("5");
    expect(favoritesBadge(99)).toBe("99");
    expect(favoritesBadge(120)).toBe("99+");
  });
});

describe("parseFavoriteIds", () => {
  it("не масив — null", () => {
    expect(parseFavoriteIds("1,2")).toBeNull();
    expect(parseFavoriteIds(null)).toBeNull();
    expect(parseFavoriteIds({ 0: "1" })).toBeNull();
  });

  it("лише рядки з цифр, без дублікатів", () => {
    expect(parseFavoriteIds(["1", 2, "abc", "3; drop", "", "1", "42"])).toEqual(["1", "42"]);
  });

  it("поза integer Postgres і нуль — відкидаються (інакше впав би весь запит)", () => {
    expect(parseFavoriteIds(["0", "007", "2147483647", "2147483648", "99999999999"])).toEqual(["2147483647"]);
  });

  it("понад 200 — обрізається до 200 найновіших", () => {
    const ids = Array.from({ length: 250 }, (_, i) => String(i + 1));
    const parsed = parseFavoriteIds(ids);
    expect(parsed).toHaveLength(MAX_FAVORITES);
    expect(parsed?.[0]).toBe("51");
    expect(parsed?.at(-1)).toBe("250");
  });
});
