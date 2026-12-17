// Картка товару на сайті: чисті правила відображення документа Payload у view-модель.
// Компоненти отримують лише ProductCardView — без знання про структуру Payload.

import type { IconName } from "@/components/Icon";
import type { Product } from "@/payload-types";

import type { CategoryTree } from "./catalog/categoryTree";
import { placeholderIcon } from "./catalog/placeholderIcon";
import { formatPrice } from "./format";
import { isInStock } from "./productDerived";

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
  | "sku"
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
  /** Потрібен лише id — для іконки заглушки фото */
  category?: Relation<{ id: number }>;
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
  /** Іконка заглушки, коли фото нема: категорія першого рівня або лапка (placeholderIcon) */
  placeholderIcon: IconName;
  /** slug тварин — для фільтра «Собакам / Котам …» */
  animals: string[];
  /**
   * Додавання в кошик прямо з картки (1 шт) — лише для поштучного товару без фасувань.
   * null — потрібен вибір фасування чи ваги, кнопка веде на сторінку товару.
   */
  quickAdd: { sku: string; slug: string; priceKopiyky: number } | null;
  /**
   * Що робить кнопка картки: `add` — кладе в кошик; `weight` / `packs` — веде на сторінку
   * товару вибрати вагу чи фасування (підпис кнопки чесно каже, що буде).
   */
  action: CardAction;
};

export type CardAction = "add" | "weight" | "packs";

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

/** Один бейдж на картці за пріоритетом: акція → новинка → хіт; товар на вагу (без фасувань) без них — «На вагу» */
export function productBadge(product: ProductCardSource): ProductCardView["badge"] {
  const badges = product.badges ?? [];
  if (badges.includes("promo")) return { kind: "promo", label: product.promoLabel?.trim() || "Акція" };
  if (badges.includes("new")) return { kind: "new", label: "Новинка" };
  if (badges.includes("hit")) return { kind: "hit", label: "Хіт" };
  // З фасуваннями товар продається фасуваннями, а не на вагу — «На вагу» лише ввело б в оману
  if (product.unit === "kg" && !hasVariants(product)) return { kind: "weight", label: "На вагу" };
  return null;
}

/** Дія кнопки картки; фасування мають пріоритет над вагою — як на сторінці товару */
export function cardAction(product: ProductCardSource): CardAction {
  if (hasVariants(product)) return "packs";
  if (product.unit === "kg") return "weight";
  return "add";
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

/** id категорії зі зв'язку — і коли Payload підставив документ, і коли лише число */
const relationId = (value: Relation<{ id: number }>): number | null =>
  typeof value === "number" ? value : (populated(value)?.id ?? null);

/** tree — кешоване дерево категорій (getCategoryTree): з нього корінь категорії для заглушки фото */
export function toProductCard(product: ProductCardSource, tree: CategoryTree): ProductCardView {
  const action = cardAction(product);
  return {
    id: String(product.id),
    title: product.title,
    href: `/product/${product.slug}`,
    brand: populated(product.brand)?.name || null,
    ...productPrice(product),
    inStock: isInStock(product),
    badge: productBadge(product),
    image: productImage(product),
    placeholderIcon: placeholderIcon(tree, relationId(product.category)),
    animals: (product.animals ?? []).flatMap((a) => populated(a)?.slug ?? []),
    quickAdd:
      action === "add" ? { sku: product.sku, slug: product.slug ?? "", priceKopiyky: product.priceKopiyky } : null,
    action,
  };
}
