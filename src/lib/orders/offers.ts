// Що продається за кожним артикулом — за даними бази. Від браузера сервер бере лише sku й кількість;
// назва, ціна, одиниця й правила ваги — звідси. Чисті функції без Payload (тестуються окремо).

import type { IconName } from "@/components/Icon";
import type { Product } from "@/payload-types";

import type { CategoryTree } from "../catalog/categoryTree";
import { placeholderIcon } from "../catalog/placeholderIcon";
import { effectiveMinGrams } from "../productDerived";
import { DEFAULT_STEP_GRAMS } from "../productPage";

type Relation<T> = number | T | null | undefined;

type MediaSize = { url?: string | null } | null | undefined;

/** Товар з Local API: лише поля, потрібні для ціни й рядка кошика (src/lib/queries/checkout.ts) */
export type OfferSource = Pick<
  Product,
  "id" | "title" | "slug" | "sku" | "unit" | "priceKopiyky" | "stockQuantity" | "minGrams" | "stepGrams"
> & {
  variants?: { sku: string; label: string; priceKopiyky: number; stockQuantity: number }[] | null;
  brand?: Relation<{ name?: string | null }>;
  images?: Relation<{ sizes?: { thumbnail?: MediaSize; card?: MediaSize } | null }>[] | null;
  category?: Relation<{ id: number }>;
};

/** Один артикул, який можна купити: фасування або товар без фасувань */
export type SkuOffer = {
  sku: string;
  productId: string;
  slug: string;
  title: string;
  brand: string | null;
  /** Назва фасування («2 кг»); null — товар без фасувань */
  packLabel: string | null;
  image: string | null;
  /** Категорія товару — для іконки заглушки фото в кошику; null — без категорії */
  categoryId: number | null;
  /** З фасуваннями — завжди поштучно */
  unit: "piece" | "kg";
  /** За штуку або за 1 кг */
  priceKopiyky: number;
  /** Залишок: штуки, для товару на вагу — грами */
  stockQuantity: number;
  minGrams: number;
  stepGrams: number;
};

const populated = <T>(value: Relation<T>): T | null => (value !== null && typeof value === "object" ? value : null);

function firstImage(product: OfferSource): string | null {
  for (const media of product.images ?? []) {
    const sizes = populated(media)?.sizes;
    const url = sizes?.thumbnail?.url ?? sizes?.card?.url;
    if (url) return url;
  }
  return null;
}

/**
 * Усі артикули опублікованих товарів. Є фасування — продаються лише вони (артикул самого товару
 * в кошик не потрапляє, як і на сторінці товару); інакше — сам товар, поштучно чи на вагу.
 */
export function offersFromProducts(products: OfferSource[]): Map<string, SkuOffer> {
  const offers = new Map<string, SkuOffer>();
  for (const product of products) {
    const base = {
      productId: String(product.id),
      slug: product.slug ?? "",
      title: product.title,
      brand: populated(product.brand)?.name?.trim() || null,
      image: firstImage(product),
      categoryId: typeof product.category === "number" ? product.category : (populated(product.category)?.id ?? null),
      minGrams: effectiveMinGrams(product.minGrams),
      stepGrams: product.stepGrams || DEFAULT_STEP_GRAMS,
    };
    const variants = product.variants ?? [];
    if (variants.length > 0) {
      for (const v of variants) {
        offers.set(v.sku, { ...base, sku: v.sku, packLabel: v.label, unit: "piece", priceKopiyky: v.priceKopiyky, stockQuantity: v.stockQuantity });
      }
    } else {
      offers.set(product.sku, {
        ...base,
        sku: product.sku,
        packLabel: null,
        unit: product.unit === "kg" ? "kg" : "piece",
        priceKopiyky: product.priceKopiyky,
        stockQuantity: product.stockQuantity,
      });
    }
  }
  return offers;
}

/** «В наявності» для рядка кошика: хоча б 1 шт або мінімальна вага (як на сторінці товару) */
export const offerInStock = (offer: SkuOffer): boolean =>
  offer.unit === "kg" ? offer.stockQuantity >= offer.minGrams : offer.stockQuantity > 0;

/** Актуальний стан позиції кошика — відповідь на запит сторінок /cart і /checkout */
export type CartQuoteLine =
  | {
      sku: string;
      status: "ok";
      productId: string;
      slug: string;
      title: string;
      brand: string | null;
      packLabel: string | null;
      image: string | null;
      /** Іконка заглушки, коли фото нема (placeholderIcon) */
      placeholderIcon: IconName;
      unit: "piece" | "kg";
      priceKopiyky: number;
      inStock: boolean;
      minGrams: number;
      stepGrams: number;
    }
  /** Артикула нема, товар не опублікований або фасування видалене */
  | { sku: string; status: "unavailable" };

/** tree — кешоване дерево категорій (getCategoryTree): з нього іконка заглушки фото */
export function quoteLines(skus: string[], offers: Map<string, SkuOffer>, tree: CategoryTree): CartQuoteLine[] {
  return skus.map((sku) => {
    const offer = offers.get(sku);
    if (!offer) return { sku, status: "unavailable" };
    // Сам залишок назовні не віддаємо — лише «в наявності / під замовлення»
    return {
      sku,
      status: "ok",
      productId: offer.productId,
      slug: offer.slug,
      title: offer.title,
      brand: offer.brand,
      packLabel: offer.packLabel,
      image: offer.image,
      placeholderIcon: placeholderIcon(tree, offer.categoryId),
      unit: offer.unit,
      priceKopiyky: offer.priceKopiyky,
      inStock: offerInStock(offer),
      minGrams: offer.minGrams,
      stepGrams: offer.stepGrams,
    };
  });
}
