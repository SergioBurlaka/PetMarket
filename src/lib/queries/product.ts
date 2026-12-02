// Дані сторінки товару: сам товар і «Схожі товари».
// Кешуються через src/lib/cache.ts, скидаються хуками Payload (окремого тегу на товар модуль кешу не має —
// будь-яка зміна товарів скидає записи тегу products).

import config from "@payload-config";
import { getPayload } from "payload";

import { cached, TAGS } from "@/lib/cache";
import { descendantIds } from "@/lib/catalog/categoryTree";
import { pickSimilar, type ProductPageView, toProductPage } from "@/lib/productPage";
import { type ProductCardView, toProductCard } from "@/lib/productView";

import { getCategoryTree } from "./catalog";
import { PUBLISHED } from "./filters";
import { PRODUCT_CARD_POPULATE, PRODUCT_CARD_SELECT } from "./productCard";
import { AS_VISITOR } from "./site";

/** Скільки товарів у «Схожих» і коли доповнювати з батьківської категорії */
export const SIMILAR_LIMIT = 5;
const SIMILAR_MIN = 3;

const sizeFields = { url: true, width: true, height: true, filename: true } as const;

/**
 * Опублікований товар за slug; чернетка чи невідомий slug — null (сторінка віддасть 404).
 * Категорія — лише id: крихти будуються з кешованого дерева категорій.
 */
export const getProductBySlug = cached(
  async (slug: string): Promise<ProductPageView | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "products",
      where: { and: [PUBLISHED, { slug: { equals: slug } }] },
      limit: 1,
      pagination: false,
      depth: 1,
      select: {
        title: true,
        slug: true,
        sku: true,
        unit: true,
        priceKopiyky: true,
        oldPriceKopiyky: true,
        stockQuantity: true,
        minGrams: true,
        stepGrams: true,
        variants: true,
        badges: true,
        promoLabel: true,
        description: true,
        composition: true,
        seo: true,
        brand: true,
        category: true,
        images: true,
      },
      populate: {
        brands: { name: true, slug: true },
        // На depth 1 Payload однаково підтягує категорію — беремо мінімум полів; сторінці потрібен лише id
        categories: { slug: true },
        media: { alt: true, sizes: { thumbnail: sizeFields, card: sizeFields, full: sizeFields } },
      },
      ...AS_VISITOR,
    });
    return docs[0] ? toProductPage(docs[0]) : null;
  },
  // media скидає тег products (src/hooks/revalidate.ts), тож фото теж оновляться
  [TAGS.products, TAGS.brands],
  "product:bySlug",
);

async function loadCards(categoryIds: number[], excludeId: string): Promise<ProductCardView[]> {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "products",
    where: { and: [PUBLISHED, { category: { in: categoryIds } }, { id: { not_equals: Number(excludeId) } }] },
    // Спершу популярні, як у каталозі за замовчуванням
    sort: ["-sortWeight", "-updatedAt", "id"],
    limit: SIMILAR_LIMIT,
    depth: 1,
    select: PRODUCT_CARD_SELECT,
    populate: PRODUCT_CARD_POPULATE,
    ...AS_VISITOR,
  });
  return docs.map(toProductCard);
}

/**
 * «Схожі товари»: до SIMILAR_LIMIT опублікованих з тієї ж категорії, крім поточного;
 * менше SIMILAR_MIN — доповнюємо з батьківської категорії (з усіма її підкатегоріями).
 */
export const getSimilarProducts = cached(
  async (productId: string, categoryId: number): Promise<ProductCardView[]> => {
    const same = await loadCards([categoryId], productId);
    if (same.length >= SIMILAR_MIN) return pickSimilar(same, [], productId, { limit: SIMILAR_LIMIT, min: SIMILAR_MIN });

    const tree = await getCategoryTree();
    const parent = tree.byId.get(categoryId)?.parent ?? null;
    const fromParent = parent === null ? [] : await loadCards(descendantIds(tree, parent), productId);
    return pickSimilar(same, fromParent, productId, { limit: SIMILAR_LIMIT, min: SIMILAR_MIN });
  },
  // Картки показують бренд і тварин; батьківська категорія — з дерева категорій
  [TAGS.products, TAGS.brands, TAGS.animals, TAGS.categories],
  "product:similar",
);
