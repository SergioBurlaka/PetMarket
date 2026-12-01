// Картка товару на сайті: чисті правила відображення документа Payload у view-модель.
// Компоненти отримують лише ProductCardView — без знання про структуру Payload.

import type { Product } from "@/payload-types";

import { formatPrice } from "./format";

/** Мінімум для товару на вагу, якщо в товарі не задано (як defaultValue поля minGrams) */
export const DEFAULT_MIN_GRAMS = 100;

type Relation<T> = number | T | null | undefined;

type MediaSource = {
  alt?: string | null;
  sizes?: { card?: { url?: string | null; width?: number | null; height?: number | null } | null } | null;
};

/** Товар з Local API з populate бренду, фото й тварин (див. src/lib/queries/home.ts) */
export type ProductCardSource = Pick<
  Product,
  | "id"
  | "title"
  | "slug"
  | "unit"
  | "priceKopiyky"
  | "oldPriceKopiyky"
  | "stockQuantity"
  | "minGrams"
  | "variants"
  | "badges"
  | "promoLabel"
> & {
  brand?: Relation<{ name?: string | null }>;
  images?: Relation<MediaSource>[] | null;
  animals?: Relation<{ slug?: string | null }>[] | null;
};

export type BadgeKind = "promo" | "new" | "hit" | "weight";

export type ProductCardView = {
  id: string;
  title: string;
  href: string;
  brand: string | null;
  price: string;
  /** Закреслена стара ціна; null — без знижки */
  oldPrice: string | null;
  inStock: boolean;
  badge: { kind: BadgeKind; label: string } | null;
  image: { url: string; alt: string; width: number; height: number } | null;
  /** slug тварин — для фільтра «Собакам / Котам …» */
  animals: string[];
};

const populated = <T>(value: Relation<T>): T | null =>
  value !== null && typeof value === "object" ? value : null;

const hasVariants = (product: ProductCardSource) => (product.variants?.length ?? 0) > 0;

/**
 * Ціна на картці: з фасуваннями — «від» найдешевшого; на вагу — «₴/кг»; інакше — «₴».
 * Стара ціна показується, лише якщо вона більша за поточну.
 */
export function productPrice(product: ProductCardSource): { price: string; oldPrice: string | null } {
  if (hasVariants(product)) {
    const cheapest = product.variants!.reduce((min, v) => (v.priceKopiyky < min.priceKopiyky ? v : min));
    const old = cheapest.oldPriceKopiyky;
    return {
      price: `від ${formatPrice(cheapest.priceKopiyky)}`,
      oldPrice: old && old > cheapest.priceKopiyky ? formatPrice(old) : null,
    };
  }
  const unit = product.unit ?? "piece";
  const old = product.oldPriceKopiyky;
  return {
    price: formatPrice(product.priceKopiyky, unit),
    oldPrice: old && old > product.priceKopiyky ? formatPrice(old, unit) : null,
  };
}

/**
 * «В наявності»: є хоч одне фасування із залишком; для товару на вагу — залишку (г)
 * вистачає хоча б на мінімальну покупку; поштучно — хоча б одна штука.
 */
export function isInStock(product: ProductCardSource): boolean {
  if (hasVariants(product)) return product.variants!.some((v) => v.stockQuantity > 0);
  if (product.unit === "kg") return product.stockQuantity >= (product.minGrams ?? DEFAULT_MIN_GRAMS);
  return product.stockQuantity > 0;
}

/** Один бейдж на картці за пріоритетом: акція → новинка → хіт; товар на вагу без них — «На вагу» */
export function productBadge(product: ProductCardSource): ProductCardView["badge"] {
  const badges = product.badges ?? [];
  if (badges.includes("promo")) return { kind: "promo", label: product.promoLabel?.trim() || "Акція" };
  if (badges.includes("new")) return { kind: "new", label: "Новинка" };
  if (badges.includes("hit")) return { kind: "hit", label: "Хіт" };
  if (product.unit === "kg") return { kind: "weight", label: "На вагу" };
  return null;
}

/** Перше фото з готовим розміром card; немає — null (картка покаже плейсхолдер) */
export function productImage(product: ProductCardSource): ProductCardView["image"] {
  for (const media of product.images ?? []) {
    const card = populated(media)?.sizes?.card;
    if (card?.url && card.width && card.height) {
      return { url: card.url, alt: populated(media)?.alt ?? product.title, width: card.width, height: card.height };
    }
  }
  return null;
}

export function toProductCard(product: ProductCardSource): ProductCardView {
  return {
    id: String(product.id),
    title: product.title,
    href: `/product/${product.slug}`,
    brand: populated(product.brand)?.name || null,
    ...productPrice(product),
    inStock: isInStock(product),
    badge: productBadge(product),
    image: productImage(product),
    animals: (product.animals ?? []).flatMap((a) => populated(a)?.slug ?? []),
  };
}
