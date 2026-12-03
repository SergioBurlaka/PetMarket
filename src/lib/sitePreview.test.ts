import { describe, expect, it } from "vitest";

import { animalPreviewUrl, categoryPreviewUrl, pagePreviewUrl, productPreviewUrl } from "./sitePreview";

describe("адреси «Переглянути» в адмінці", () => {
  it("товар — лише опублікований", () => {
    expect(productPreviewUrl({ slug: "optimeal-cat", status: "published" })).toBe("/product/optimeal-cat");
    expect(productPreviewUrl({ slug: "optimeal-cat", status: "draft" })).toBeNull();
    expect(productPreviewUrl({ status: "published" })).toBeNull();
  });

  it("тварина — /{slug}", () => {
    expect(animalPreviewUrl({ slug: "cats" })).toBe("/cats");
    expect(animalPreviewUrl({})).toBeNull();
  });

  it("категорія — шлях через батьків (батько як id чи вкладений документ)", () => {
    const all = [
      { id: 1, name: "Наповнювачі", slug: "litter", parent: null },
      { id: 2, name: "Силікагелеві", slug: "silica", parent: 1 },
      { id: 3, name: "Грудкові", slug: "clumping", parent: { id: 1, slug: "litter" } },
    ];
    expect(categoryPreviewUrl(all[1], all)).toBe("/catalog/litter/silica");
    expect(categoryPreviewUrl(all[2], all)).toBe("/catalog/litter/clumping");
    expect(categoryPreviewUrl(all[0], all)).toBe("/catalog/litter");
    expect(categoryPreviewUrl({ id: 9, name: "Нова", slug: "new", parent: 1 }, all)).toBe("/catalog/litter/new");
    expect(categoryPreviewUrl({ name: "Без id" }, all)).toBeNull();
  });

  it("текстова сторінка — /{slug}, невідомий slug — null", () => {
    expect(pagePreviewUrl({ slug: "terms" })).toBe("/terms");
    expect(pagePreviewUrl({ slug: "faq" })).toBeNull();
    expect(pagePreviewUrl({})).toBeNull();
  });
});
