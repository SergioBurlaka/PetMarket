// Обчислення руху складу між двома версіями товару.
// Склад один на всі магазини: залишок — одне число на товар або на кожне фасування.

export type StockSnapshot = {
  stockQuantity?: number | null;
  variants?: { id?: string | null; sku?: string | null; stockQuantity?: number | null }[] | null;
};

export type StockChange = {
  /** null — залишок самого товару; інакше — артикул фасування */
  variantSku: string | null;
  delta: number;
  quantityAfter: number;
};

const qty = (value: number | null | undefined): number => value ?? 0;

/**
 * Зміни залишку товару і кожного фасування. Фасування зіставляються за id рядка
 * масиву, а не за артикулом — щоб перейменування артикула не виглядало як рух.
 * Додане фасування з залишком — надходження, видалене — списання до нуля:
 * інакше товар на складі з'являвся б чи зникав без сліду в журналі.
 */
export function computeStockChanges(previous: StockSnapshot, next: StockSnapshot): StockChange[] {
  const changes: StockChange[] = [];

  if (qty(previous.stockQuantity) !== qty(next.stockQuantity)) {
    changes.push({
      variantSku: null,
      delta: qty(next.stockQuantity) - qty(previous.stockQuantity),
      quantityAfter: qty(next.stockQuantity),
    });
  }

  const previousById = new Map((previous.variants ?? []).filter((v) => v.id).map((v) => [v.id, v]));
  const nextIds = new Set((next.variants ?? []).map((v) => v.id).filter(Boolean));

  for (const variant of next.variants ?? []) {
    const before = variant.id ? previousById.get(variant.id) : undefined;
    const delta = qty(variant.stockQuantity) - qty(before?.stockQuantity);
    if (delta === 0) continue;
    changes.push({ variantSku: variant.sku ?? null, delta, quantityAfter: qty(variant.stockQuantity) });
  }

  for (const [id, removed] of previousById) {
    if (nextIds.has(id) || qty(removed.stockQuantity) === 0) continue;
    changes.push({ variantSku: removed.sku ?? null, delta: -qty(removed.stockQuantity), quantityAfter: 0 });
  }
  return changes;
}
