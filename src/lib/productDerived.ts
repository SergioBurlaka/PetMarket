// Похідні поля товару: рахуються з цін, залишків і фасувань і зберігаються в документі,
// щоб каталог міг фільтрувати й сортувати за ними прямо в SQL (див. хук products beforeChange).

/** Мінімум для товару на вагу, якщо в товарі не задано (як defaultValue поля minGrams) */
export const DEFAULT_MIN_GRAMS = 100;

export type DerivedSource = {
  unit?: "piece" | "kg" | null;
  priceKopiyky: number;
  oldPriceKopiyky?: number | null;
  stockQuantity: number;
  minGrams?: number | null;
  variants?: { priceKopiyky: number; oldPriceKopiyky?: number | null; stockQuantity: number }[] | null;
  badges?: ("hit" | "new" | "promo")[] | null;
};

export type DerivedFields = {
  /** Найменша ціна, коп.: з фасувань, якщо вони є; на вагу — за 1 кг */
  minPriceKopiyky: number;
  inStock: boolean;
  /** Є стара ціна, більша за поточну (товару або хоч одного фасування) */
  hasDiscount: boolean;
  /** Вага для сортування «Спочатку популярні»: хіти — вище */
  sortWeight: number;
};

const variantsOf = (product: DerivedSource) => product.variants ?? [];

const isDiscounted = (price: number, old: number | null | undefined) => typeof old === "number" && old > price;

/**
 * «В наявності»: є хоч одне фасування із залишком; для товару на вагу — залишку (г)
 * вистачає хоча б на мінімальну покупку; поштучно — хоча б одна штука.
 */
export function isInStock(product: DerivedSource): boolean {
  const variants = variantsOf(product);
  if (variants.length > 0) return variants.some((v) => v.stockQuantity > 0);
  if (product.unit === "kg") return product.stockQuantity >= (product.minGrams ?? DEFAULT_MIN_GRAMS);
  return product.stockQuantity > 0;
}

export function deriveProductFields(product: DerivedSource): DerivedFields {
  const variants = variantsOf(product);
  return {
    minPriceKopiyky:
      variants.length > 0 ? Math.min(...variants.map((v) => v.priceKopiyky)) : product.priceKopiyky,
    inStock: isInStock(product),
    hasDiscount:
      variants.length > 0
        ? variants.some((v) => isDiscounted(v.priceKopiyky, v.oldPriceKopiyky))
        : isDiscounted(product.priceKopiyky, product.oldPriceKopiyky),
    sortWeight: product.badges?.includes("hit") ? 1 : 0,
  };
}
