import { describe, expect, it } from "vitest";

import { buildCategoryTree } from "@/lib/catalog/categoryTree";

import { buildSitemap, type SitemapInput, type SitemapProduct } from "./sitemap";

const absolute = (path: string) => `https://mypets.example${path}`;

const product = (over: Partial<SitemapProduct>): SitemapProduct => ({
  slug: "korm",
  status: "published",
  updatedAt: "2026-12-01T10:00:00.000Z",
  categoryId: null,
  animalIds: [],
  image: null,
  ...over,
});

// Корм → Сухий корм; Наповнювачі → Силікагелеві (без товарів); Іграшки (без товарів)
const tree = buildCategoryTree([
  { id: 1, name: "Корм", slug: "food", parent: null, order: 1 },
  { id: 2, name: "Сухий корм", slug: "dry", parent: 1, order: 1 },
  { id: 3, name: "Наповнювачі", slug: "litter", parent: null, order: 2 },
  { id: 4, name: "Силікагелеві", slug: "silica", parent: 3, order: 1 },
  { id: 5, name: "Іграшки", slug: "toys", parent: null, order: 3 },
]);

const input = (over: Partial<SitemapInput> = {}): SitemapInput => ({
  products: [
    product({ slug: "dry-cat", categoryId: 2, animalIds: ["10"], updatedAt: "2026-12-02T10:00:00.000Z", image: "/api/media/file/dry.jpg" }),
    product({ slug: "litter-x", categoryId: 4, animalIds: ["10"] }),
    product({ slug: "draft", status: "draft", categoryId: 5, animalIds: ["20"], updatedAt: "2026-12-03T10:00:00.000Z" }),
  ],
  tree,
  animals: [
    { id: "10", slug: "cat" },
    { id: "20", slug: "parrot" },
  ],
  pages: [
    { slug: "delivery", updatedAt: "2026-11-30T10:00:00.000Z" },
    { slug: "about", updatedAt: "2026-11-30T10:00:00.000Z" },
  ],
  ...over,
});

const urls = (i: SitemapInput) => buildSitemap(i, absolute).map((e) => e.url);

describe("buildSitemap", () => {
  it("головна, каталог, категорії повним шляхом, тварини, товари, текстові сторінки — абсолютні адреси", () => {
    expect(urls(input())).toEqual([
      "https://mypets.example/",
      "https://mypets.example/catalog",
      "https://mypets.example/catalog/food",
      "https://mypets.example/catalog/food/dry",
      "https://mypets.example/catalog/litter",
      "https://mypets.example/catalog/litter/silica",
      "https://mypets.example/cat",
      "https://mypets.example/product/dry-cat",
      "https://mypets.example/product/litter-x",
      "https://mypets.example/delivery",
      "https://mypets.example/about",
    ]);
  });

  it("без чернеток: ні товару, ні категорії й тварини, де є лише чернетка", () => {
    const list = urls(input());
    expect(list).not.toContain("https://mypets.example/product/draft");
    expect(list).not.toContain("https://mypets.example/catalog/toys");
    expect(list).not.toContain("https://mypets.example/parrot");
  });

  it("без службових сторінок, фільтрів і ?pack", () => {
    const list = urls(input({ pages: [...input().pages, { slug: "cart", updatedAt: "2026-11-30T10:00:00.000Z" }] }));
    for (const url of list) {
      expect(url).not.toMatch(/\/(search|cart|checkout|favorites|admin)\b/);
      expect(url).not.toContain("?");
    }
  });

  it("lastModified: товар — свій updatedAt; категорія — найновіший товар гілки разом із підкатегоріями", () => {
    const entries = buildSitemap(input(), absolute);
    const at = (url: string) => entries.find((e) => e.url === absolute(url))?.lastModified;
    expect(at("/product/dry-cat")).toEqual(new Date("2026-12-02T10:00:00.000Z"));
    expect(at("/catalog/food")).toEqual(new Date("2026-12-02T10:00:00.000Z"));
    expect(at("/catalog/litter")).toEqual(new Date("2026-12-01T10:00:00.000Z"));
    // Чернетка новіша, але дату головної не зсуває
    expect(at("/")).toEqual(new Date("2026-12-02T10:00:00.000Z"));
  });

  it("фото товару — абсолютною адресою; без фото — поля images нема", () => {
    const entries = buildSitemap(input(), absolute);
    expect(entries.find((e) => e.url.endsWith("/product/dry-cat"))?.images).toEqual(["https://mypets.example/api/media/file/dry.jpg"]);
    expect(entries.find((e) => e.url.endsWith("/product/litter-x"))).not.toHaveProperty("images");
  });

  it("фото вже з повною адресою (зовнішнє сховище) не дописується до SITE_URL", () => {
    const entries = buildSitemap(input({ products: [product({ slug: "a", image: "https://cdn.example/a.jpg" })] }), absolute);
    expect(entries.find((e) => e.url.endsWith("/product/a"))?.images).toEqual(["https://cdn.example/a.jpg"]);
  });

  it("без товарів — лише головна, каталог і текстові сторінки", () => {
    expect(urls(input({ products: [] }))).toEqual([
      "https://mypets.example/",
      "https://mypets.example/catalog",
      "https://mypets.example/delivery",
      "https://mypets.example/about",
    ]);
  });
});
