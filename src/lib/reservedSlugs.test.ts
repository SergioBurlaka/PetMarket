import { describe, expect, it } from "vitest";

import { isReservedSlug, RESERVED_TOP_LEVEL_SLUGS } from "./reservedSlugs";

describe("isReservedSlug", () => {
  it("містить сторінки сайту й службові файли", () => {
    for (const slug of ["catalog", "product", "cart", "checkout", "admin", "api", "favicon", "icon", "manifest", "robots", "sitemap", "opengraph-image", "healthz"]) {
      expect(isReservedSlug(slug)).toBe(true);
    }
    expect(RESERVED_TOP_LEVEL_SLUGS).toHaveLength(23);
  });

  it("містить сторінки, на які вже ведуть посилання з шапки й підвалу", () => {
    for (const slug of ["favorites", "returns", "delivery", "about", "privacy", "terms", "cart", "search"]) {
      expect(isReservedSlug(slug)).toBe(true);
    }
  });

  it("не залежить від регістру й пробілів по краях", () => {
    expect(isReservedSlug(" Catalog ")).toBe(true);
  });

  it("звичайні slug тварин дозволені", () => {
    for (const slug of ["dog", "cat", "parrot", "rodent", "fish", "catalogs", "api-dog"]) {
      expect(isReservedSlug(slug)).toBe(false);
    }
  });
});
