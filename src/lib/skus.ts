// Артикул (SKU) унікальний глобально: серед products.sku і всіх variants[].sku разом.
// За артикулом товари зіставлятимуться з касою Checkbox, тож дубль = помилка в обліку.

export type SkuOwner = {
  id?: number | string | null;
  title?: string | null;
  sku?: string | null;
  variants?: { sku?: string | null }[] | null;
};

export type SkuEntry = { sku: string; path: string };

export type SkuConflict = SkuEntry & { productTitle: string };

/**
 * Нормалізація: лише пробіли по краях. Регістр зберігаємо як є — так само
 * порівнюють запит до БД і unique-індекс products.sku, тож правило одне скрізь.
 */
export const normalizeSku = (sku: string): string => sku.trim();

/** Усі непорожні артикули товару з шляхом поля (sku, variants.0.sku, …) */
export function collectSkus(product: SkuOwner): SkuEntry[] {
  const entries: SkuEntry[] = [];
  if (product.sku?.trim()) entries.push({ sku: normalizeSku(product.sku), path: "sku" });
  product.variants?.forEach((variant, i) => {
    if (variant.sku?.trim()) entries.push({ sku: normalizeSku(variant.sku), path: `variants.${i}.sku` });
  });
  return entries;
}

/**
 * Конфлікти артикулів товару: повтори всередині самого товару
 * і збіги з іншими товарами (їхніми sku або артикулами варіантів).
 */
export function findSkuConflicts(product: SkuOwner, others: SkuOwner[]): SkuConflict[] {
  const conflicts: SkuConflict[] = [];
  const ownTitle = product.title ?? "цей товар";

  const takenElsewhere = new Map<string, string>();
  for (const other of others) {
    if (product.id != null && other.id === product.id) continue;
    for (const { sku } of collectSkus(other)) {
      takenElsewhere.set(sku, other.title ?? `#${other.id}`);
    }
  }

  const seenInProduct = new Set<string>();
  for (const entry of collectSkus(product)) {
    const otherTitle = takenElsewhere.get(entry.sku);
    if (otherTitle) {
      conflicts.push({ ...entry, productTitle: otherTitle });
    } else if (seenInProduct.has(entry.sku)) {
      conflicts.push({ ...entry, productTitle: ownTitle });
    }
    seenInProduct.add(entry.sku);
  }
  return conflicts;
}

export const skuConflictMessage = ({ sku, productTitle }: SkuConflict): string =>
  `Артикул ${sku} вже використовується в товарі «${productTitle}»`;
