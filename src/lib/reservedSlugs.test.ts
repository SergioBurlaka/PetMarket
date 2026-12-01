import { describe, expect, it } from "vitest";

import { isReservedSlug, RESERVED_TOP_LEVEL_SLUGS } from "./reservedSlugs";

describe("isReservedSlug", () => {
  it("містить сторінки сайту й службові файли", () => {
    for (const slug of ["catalog", "product", "cart", "checkout", "admin", "api", "favicon", "icon", "manifest", "robots", "sitemap"]) {
      expect(isReservedSlug(slug)).toBe(true);
    }
    expect(RESERVED_TOP_LEVEL_SLUGS).toHaveLength(16);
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
