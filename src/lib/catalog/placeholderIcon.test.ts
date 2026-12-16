import { describe, expect, it } from "vitest";

import { buildCategoryTree } from "./categoryTree";
import { PLACEHOLDER_FALLBACK_ICON, placeholderIcon } from "./placeholderIcon";

const tree = buildCategoryTree([
  { id: 1, name: "Корм", slug: "food", parent: null, order: 0, icon: "bowl" },
  { id: 2, name: "Сухий", slug: "dry", parent: 1, order: 0, icon: "box" },
  { id: 3, name: "Для кошенят", slug: "kitten", parent: 2, order: 0 },
  { id: 4, name: "Наповнювачі", slug: "litter", parent: null, order: 1, icon: null },
  { id: 5, name: "Силікагелеві", slug: "silica", parent: 4, order: 0, icon: "sand" },
  { id: 6, name: "Інше", slug: "other", parent: null, order: 2, icon: "no-such-icon" },
]);

describe("placeholderIcon", () => {
  it("іконка категорії першого рівня — і для підкатегорій будь-якої глибини", () => {
    expect(placeholderIcon(tree, 1)).toBe("bowl");
    expect(placeholderIcon(tree, 2)).toBe("bowl");
    expect(placeholderIcon(tree, 3)).toBe("bowl");
  });

  it("у кореня порожнє поле «Іконка» — лапка, а не іконка підкатегорії", () => {
    expect(placeholderIcon(tree, 5)).toBe(PLACEHOLDER_FALLBACK_ICON);
  });

  it("невідома назва іконки — лапка", () => {
    expect(placeholderIcon(tree, 6)).toBe("paw");
  });

  it("категорії нема або її нема в дереві — лапка", () => {
    expect(placeholderIcon(tree, null)).toBe("paw");
    expect(placeholderIcon(tree, undefined)).toBe("paw");
    expect(placeholderIcon(tree, 999)).toBe("paw");
  });
});
