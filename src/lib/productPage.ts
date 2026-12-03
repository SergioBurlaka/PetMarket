// Сторінка товару: чисті правила відображення документа Payload у view-модель, SEO і JSON-LD.
// Компоненти отримують лише ProductPageView — без знання про структуру Payload.

import type { Product } from "@/payload-types";

import { formatPrice } from "./format";
import { effectiveMinGrams, isInStock } from "./productDerived";
import { type ProductCardView, productBadge } from "./productView";
import { type PackUnit, unitPriceKopiyky } from "./weight";

type Relation<T> = number | T | null | undefined;

type MediaSize = { url?: string | null; width?: number | null; height?: number | null } | null | undefined;

type MediaSource = {
  alt?: string | null;
  sizes?: { thumbnail?: MediaSize; card?: MediaSize; full?: MediaSize } | null;
};

/** Товар з Local API: бренд і фото — populate, категорія — лише id (дерево категорій окремо, з кешу) */
export type ProductPageSource = Pick<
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
  | "stepGrams"
  | "variants"
  | "badges"
  | "promoLabel"
  | "description"
  | "composition"
  | "seo"
> & {
  brand?: Relation<{ name?: string | null; slug?: string | null }>;
  category?: Relation<{ id: number }>;
  animals?: Relation<{ id: number; slug?: string | null }>[] | null;
  images?: Relation<MediaSource>[] | null;
};

export type RichTextState = NonNullable<Product["description"]>;

export type Image = { url: string; width: number; height: number };

export type GalleryImage = { alt: string; full: Image; thumb: Image };

export type UnitPrice = { kopiyky: number; per: "кг" | "л" };

export type Pack = {
  sku: string;
  label: string;
  priceKopiyky: number;
  /** Закреслена ціна; null — без знижки */
  oldPriceKopiyky: number | null;
  inStock: boolean;
  /** Ціна за кг / л; null — обсяг фасування не задано */
  unitPrice: UnitPrice | null;
};

/** Як продається товар: поштучно, фасуваннями або на вагу */
export type Sale =
  | { kind: "piece"; sku: string; priceKopiyky: number; oldPriceKopiyky: number | null; inStock: boolean }
  | { kind: "packs"; packs: Pack[] }
  | {
      kind: "weight";
      sku: string;
      /** Ціна за 1 кг, коп. */
      priceKopiyky: number;
      oldPriceKopiyky: number | null;
      inStock: boolean;
      minGrams: number;
      stepGrams: number;
    };

export type ProductPageView = {
  id: string;
  title: string;
  slug: string;
  /** Артикул товару (у фасувань — свої) */
  sku: string;
  href: string;
  brand: { name: string; href: string | null } | null;
  categoryId: number | null;
  /** Тварини товару — «Схожі товари» лише для них */
  animalIds: number[];
  badge: ProductCardView["badge"];
  images: GalleryImage[];
  sale: Sale;
  /** Опис з адмінки; порожній — null (вкладка не показується) */
  description: RichTextState | null;
  composition: string | null;
  seo: { title: string | null; description: string | null };
};

/** Крок ваги за замовчуванням — як defaultValue поля stepGrams */
export const DEFAULT_STEP_GRAMS = 10;

const populated = <T>(value: Relation<T>): T | null => (value !== null && typeof value === "object" ? value : null);

const relationId = (value: Relation<{ id: number }>): number | null =>
  typeof value === "number" ? value : (populated(value)?.id ?? null);

const discounted = (price: number, old: number | null | undefined): number | null =>
  typeof old === "number" && old > price ? old : null;

const toImage = (size: MediaSize): Image | null =>
  size?.url && size.width && size.height ? { url: size.url, width: size.width, height: size.height } : null;

/** Фото галереї: велике — full (запасне card), мініатюра — thumbnail (запасне card); без жодного розміру — пропускаємо */
export function galleryImages(images: ProductPageSource["images"], title: string): GalleryImage[] {
  return (images ?? []).flatMap((media) => {
    const m = populated(media);
    const card = toImage(m?.sizes?.card);
    const full = toImage(m?.sizes?.full) ?? card;
    const thumb = toImage(m?.sizes?.thumbnail) ?? card ?? full;
    return full && thumb ? [{ alt: m?.alt?.trim() || title, full, thumb }] : [];
  });
}

/** Чи є в документі Lexical хоч якийсь текст (порожній редактор зберігає порожній абзац) */
export function hasRichText(state: Product["description"]): state is RichTextState {
  const hasText = (node: unknown): boolean => {
    if (!node || typeof node !== "object") return false;
    const n = node as { text?: unknown; children?: unknown };
    if (typeof n.text === "string" && n.text.trim()) return true;
    return Array.isArray(n.children) && n.children.some(hasText);
  };
  return !!state && hasText(state.root);
}

export function productSale(product: ProductPageSource): Sale {
  const variants = product.variants ?? [];
  if (variants.length > 0) {
    return {
      kind: "packs",
      packs: variants.map((v) => ({
        sku: v.sku,
        label: v.label,
        priceKopiyky: v.priceKopiyky,
        oldPriceKopiyky: discounted(v.priceKopiyky, v.oldPriceKopiyky),
        inStock: v.stockQuantity > 0,
        unitPrice: unitPriceKopiyky(v.priceKopiyky, v.packAmount, v.packUnit as PackUnit | null | undefined),
      })),
    };
  }
  const common = {
    sku: product.sku,
    priceKopiyky: product.priceKopiyky,
    oldPriceKopiyky: discounted(product.priceKopiyky, product.oldPriceKopiyky),
    inStock: isInStock(product),
  };
  if (product.unit === "kg") {
    return {
      kind: "weight",
      ...common,
      minGrams: effectiveMinGrams(product.minGrams),
      stepGrams: product.stepGrams || DEFAULT_STEP_GRAMS,
    };
  }
  return { kind: "piece", ...common };
}

export function toProductPage(product: ProductPageSource): ProductPageView {
  const brand = populated(product.brand);
  return {
    id: String(product.id),
    title: product.title,
    slug: product.slug ?? "",
    sku: product.sku,
    href: `/product/${product.slug}`,
    brand: brand?.name
      ? { name: brand.name, href: brand.slug ? `/catalog?brand=${encodeURIComponent(brand.slug)}` : null }
      : null,
    categoryId: relationId(product.category),
    animalIds: (product.animals ?? []).flatMap((a) => relationId(a) ?? []),
    badge: productBadge(product),
    images: galleryImages(product.images, product.title),
    sale: productSale(product),
    description: hasRichText(product.description) ? product.description : null,
    composition: product.composition?.trim() || null,
    seo: { title: product.seo?.title?.trim() || null, description: product.seo?.description?.trim() || null },
  };
}

/**
 * Фасування, яке показати: з ?pack, якщо таке є; інакше перше із залишком; інакше перше.
 * Фасування без залишку теж можна вибрати — тоді кнопка «Замовити».
 */
export function selectPack(packs: Pack[], requestedSku?: string | null): Pack {
  return packs.find((p) => p.sku === requestedSku) ?? packs.find((p) => p.inStock) ?? packs[0];
}

/** Ціна для тексту опису й підказок: «від 329 ₴», «189 ₴/кг», «129,50 ₴» */
export function priceText(sale: Sale): string {
  if (sale.kind === "packs") return `від ${formatPrice(Math.min(...sale.packs.map((p) => p.priceKopiyky)))}`;
  return formatPrice(sale.priceKopiyky, sale.kind === "weight" ? "kg" : "piece");
}

/** title і description: з полів SEO, а якщо порожні — шаблон */
export function productSeo(view: ProductPageView): { title: string; description: string } {
  const by = view.brand ? ` ${view.brand.name}` : "";
  return {
    title: view.seo.title ?? `${view.title} — купити в Запоріжжі | My Pets Shop`,
    description:
      view.seo.description ??
      `${view.title}${by} за ціною ${priceText(view.sale)} у зоомагазині My Pets Shop. Самовивіз з 3 магазинів у Запоріжжі, доставка Новою Поштою по Україні.`,
  };
}

/**
 * Наявність для schema.org — лише два стани, як на сторінці: «В наявності» → InStock,
 * «Під замовлення» → PreOrder. OutOfStock навмисно немає: товар без залишку магазин не знімає
 * з продажу, а привозить під замовлення (рішення власника). Не «виправляти» на OutOfStock.
 */
const AVAILABILITY = { in: "https://schema.org/InStock", out: "https://schema.org/PreOrder" } as const;

/** Ціна для schema.org — гривні з двома знаками через крапку: 12950 → "129.50" */
const schemaPrice = (kopiyky: number) => (kopiyky / 100).toFixed(2);

/**
 * JSON-LD Product. Фасування — AggregateOffer (найменша й найбільша ціна), на вагу — ціна за 1 кг.
 * absolute — перетворює шлях сайту на абсолютний URL (src/lib/siteUrl.ts).
 */
export function productJsonLd(view: ProductPageView, absolute: (path: string) => string): Record<string, unknown> {
  const { sale } = view;
  const url = absolute(view.href);
  const availability = (inStock: boolean) => (inStock ? AVAILABILITY.in : AVAILABILITY.out);

  let offers: Record<string, unknown>;
  if (sale.kind === "packs") {
    const prices = sale.packs.map((p) => p.priceKopiyky);
    offers = {
      "@type": "AggregateOffer",
      priceCurrency: "UAH",
      lowPrice: schemaPrice(Math.min(...prices)),
      highPrice: schemaPrice(Math.max(...prices)),
      offerCount: sale.packs.length,
      availability: availability(sale.packs.some((p) => p.inStock)),
      url,
    };
  } else {
    offers = {
      "@type": "Offer",
      priceCurrency: "UAH",
      price: schemaPrice(sale.priceKopiyky),
      availability: availability(sale.inStock),
      url,
      ...(sale.kind === "weight"
        ? {
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: schemaPrice(sale.priceKopiyky),
              priceCurrency: "UAH",
              referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "KGM" },
            },
          }
        : {}),
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: view.title,
    sku: view.sku,
    // Порожній масив image Rich Results вважає помилкою — без фото поле не пишемо
    ...(view.images.length > 0 ? { image: view.images.map((i) => absolute(i.full.url)) } : {}),
    ...(view.brand ? { brand: { "@type": "Brand", name: view.brand.name } } : {}),
    description: productSeo(view).description,
    offers,
  };
}

/**
 * «Схожі товари»: спершу з тієї ж категорії, без поточного; якщо їх менше min —
 * доповнюємо з батьківської категорії (без повторів). Не більше limit.
 */
export function pickSimilar<T extends { id: string }>(
  sameCategory: T[],
  parentCategory: T[],
  currentId: string,
  { limit = 5, min = 3 } = {},
): T[] {
  const picked = sameCategory.filter((p) => p.id !== currentId).slice(0, limit);
  if (picked.length >= min) return picked;
  const seen = new Set([currentId, ...picked.map((p) => p.id)]);
  const extra = parentCategory.filter((p) => !seen.has(p.id));
  return [...picked, ...extra].slice(0, limit);
}
