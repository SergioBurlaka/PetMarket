// Дані sitemap: усі опубліковані товари (лише потрібні поля) і текстові сторінки.
// Дерево категорій і тварини — з уже кешованих getter-ів (getCategoryTree, getAnimals).

import config from "@payload-config";
import { getPayload } from "payload";

import { cached, TAGS } from "@/lib/cache";
import type { SitemapPage, SitemapProduct } from "@/lib/seo/sitemap";

import { PUBLISHED } from "./filters";
import { AS_VISITOR } from "./site";

type MediaSize = { url?: string | null } | null | undefined;
type MediaRef = number | { sizes?: { full?: MediaSize; card?: MediaSize } | null } | null | undefined;

const relationId = (value: number | { id: number } | null | undefined): number | null =>
  typeof value === "number" ? value : (value?.id ?? null);

/** Перше фото: розмір full, запасний — card (як на сторінці товару) */
function firstImage(images: MediaRef[] | null | undefined): string | null {
  const first = images?.[0];
  if (!first || typeof first === "number") return null;
  return first.sizes?.full?.url || first.sizes?.card?.url || null;
}

export const getSitemapData = cached(
  async (): Promise<{ products: SitemapProduct[]; pages: SitemapPage[] }> => {
    const payload = await getPayload({ config });
    const [products, pages] = await Promise.all([
      payload.find({
        collection: "products",
        where: PUBLISHED,
        pagination: false,
        depth: 1,
        select: { slug: true, status: true, updatedAt: true, category: true, animals: true, images: true },
        // depth 1 — заради фото; категорію й тварин Payload теж підтягує — беремо мінімум, потрібні лише id.
        // filename потрібен, інакше Payload не збирає url розміру
        populate: {
          categories: { slug: true },
          animals: { slug: true },
          media: { sizes: { full: { url: true, filename: true }, card: { url: true, filename: true } } },
        },
        ...AS_VISITOR,
      }),
      payload.find({ collection: "pages", pagination: false, depth: 0, select: { slug: true, updatedAt: true }, ...AS_VISITOR }),
    ]);
    return {
      products: products.docs.map((p) => ({
        slug: p.slug ?? "",
        status: p.status ?? "published",
        updatedAt: p.updatedAt,
        categoryId: relationId(p.category),
        animalIds: (p.animals ?? [])
          .map(relationId)
          .filter((id) => id !== null)
          .map(String),
        image: firstImage(p.images),
      })),
      pages: pages.docs.map((page) => ({ slug: page.slug, updatedAt: page.updatedAt })),
    };
  },
  // Усі колекції з populate; media скидає тег products (src/hooks/revalidate.ts) — фото в sitemap теж оновляться
  [TAGS.products, TAGS.categories, TAGS.animals, TAGS.pages],
  "sitemap:data",
);
