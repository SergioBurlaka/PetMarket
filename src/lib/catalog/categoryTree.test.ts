import { describe, expect, it } from "vitest";

import { ancestry, buildCategoryTree, categoryHref, childrenOf, descendantIds, findByPath } from "./categoryTree";

const tree = buildCategoryTree([
  { id: 1, name: "Наповнювачі", slug: "litter", parent: null, order: 2 },
  { id: 2, name: "Силікагелеві", slug: "silica", parent: 1, order: 1 },
  { id: 3, name: "Деревні", slug: "wood", parent: 1, order: 2 },
  { id: 4, name: "Корм", slug: "food", parent: null, order: 1 },
  { id: 5, name: "Дрібні гранули", slug: "fine", parent: 2, order: 1 },
  // Інша гілка з тим самим slug — шлях має розрізняти
  { id: 6, name: "Іграшки", slug: "toys", parent: null, order: 3 },
  { id: 7, name: "Деревні іграшки", slug: "wood", parent: 6, order: 1 },
]);

describe("categoryTree", () => {
  it("знаходить категорію за повним шляхом slug", () => {
    expect(findByPath(tree, ["litter"])?.id).toBe(1);
    expect(findByPath(tree, ["litter", "silica", "fine"])?.id).toBe(5);
    expect(findByPath(tree, ["toys", "wood"])?.id).toBe(7);
  });

  it("невідомий або «перескочений» шлях — null", () => {
    expect(findByPath(tree, ["nope"])).toBeNull();
    expect(findByPath(tree, ["silica"])).toBeNull();
    expect(findByPath(tree, ["food", "silica"])).toBeNull();
  });

  it("нащадки включають саму категорію й усі рівні нижче", () => {
    expect(descendantIds(tree, 1).sort()).toEqual([1, 2, 3, 5]);
    expect(descendantIds(tree, 4)).toEqual([4]);
  });

  it("діти — за полем order; корені теж", () => {
    expect(childrenOf(tree, null).map((c) => c.slug)).toEqual(["food", "litter", "toys"]);
    expect(childrenOf(tree, 1).map((c) => c.slug)).toEqual(["silica", "wood"]);
  });

  it("предки й URL", () => {
    expect(ancestry(tree, 5).map((c) => c.slug)).toEqual(["litter", "silica", "fine"]);
    expect(categoryHref(tree, 5)).toBe("/catalog/litter/silica/fine");
  });
});
