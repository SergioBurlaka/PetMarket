import { describe, expect, it } from "vitest";

import { buildCategoryTree } from "./categoryTree";
import { animalFacet, brandFacet, childrenWithProducts, type FacetRow } from "./facets";

const brands = [
  { id: 1, slug: "optimeal", name: "Optimeal" },
  { id: 2, slug: "miau", name: "Мяу!" },
  { id: 3, slug: "royal-canin", name: "Royal Canin" },
];
const animals = [
  { id: 10, slug: "dog", name: "Собаки" },
  { id: 11, slug: "cat", name: "Коти" },
  { id: 12, slug: "fish", name: "Рибки" },
];
const rows: FacetRow[] = [
  { brand: 2, animals: [11], category: 2 },
  { brand: 1, animals: [11], category: 2 },
  { brand: 1, animals: [10, 11], category: 4 },
  { brand: null, animals: [], category: 4 },
];

describe("brandFacet", () => {
  it("рахує товари, сортує за кількістю, ховає порожні", () => {
    expect(brandFacet(rows, brands, [])).toEqual([
      { slug: "optimeal", name: "Optimeal", count: 2 },
      { slug: "miau", name: "Мяу!", count: 1 },
    ]);
  });

  it("вибраний бренд лишається навіть з нулем — щоб його можна було зняти", () => {
    expect(brandFacet(rows, brands, ["royal-canin"]).map((b) => b.slug)).toContain("royal-canin");
  });
});

describe("animalFacet", () => {
  it("рахує товари для кожної тварини в порядку CMS", () => {
    expect(animalFacet(rows, animals, [])).toEqual([
      { slug: "dog", name: "Собаки", count: 1 },
      { slug: "cat", name: "Коти", count: 3 },
    ]);
  });
});

describe("childrenWithProducts", () => {
  const tree = buildCategoryTree([
    { id: 1, name: "Наповнювачі", slug: "litter", parent: null, order: 1 },
    { id: 2, name: "Силікагелеві", slug: "silica", parent: 1, order: 1 },
    { id: 3, name: "Деревні", slug: "wood", parent: 1, order: 2 },
    { id: 4, name: "Корм", slug: "food", parent: null, order: 0 },
    { id: 5, name: "Іграшки", slug: "toys", parent: null, order: 2 },
  ]);

  it("лише діти, у гілці яких є товари", () => {
    expect(childrenWithProducts(tree, 1, rows).map((c) => c.slug)).toEqual(["silica"]);
    // Корені: «Наповнювачі» — через товари в підкатегорії
    expect(childrenWithProducts(tree, null, rows).map((c) => c.slug)).toEqual(["food", "litter"]);
  });
});
