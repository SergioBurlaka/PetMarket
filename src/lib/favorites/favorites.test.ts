import { describe, expect, it } from "vitest";

import { MAX_FAVORITES, parseFavorites, toggleFavorite } from "./favorites";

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
