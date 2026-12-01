// Дрібні правила тексту й навігації каталогу.

/** Форма слова за числом: pluralUk(1, ["товар","товари","товарів"]) → «товар»; 2 → «товари»; 5, 11, 12 → «товарів» */
export function pluralUk(n: number, [one, few, many]: [string, string, string]): string {
  const abs = Math.abs(n);
  const lastTwo = abs % 100;
  const last = abs % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export const productsCount = (n: number): string => `${n} ${pluralUk(n, ["товар", "товари", "товарів"])}`;

export type PageItem = number | "gap";

/**
 * Номери сторінок з «…»: перша, остання й сусіди поточної.
 * paginationItems(1, 6) → [1, 2, "gap", 6]; paginationItems(5, 10) → [1, "gap", 4, 5, 6, "gap", 10]
 */
export function paginationItems(current: number, total: number): PageItem[] {
  if (total <= 1) return [];
  const pages = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const items: PageItem[] = [];
  for (const [i, page] of sorted.entries()) {
    const prev = sorted[i - 1];
    // Пропуск рівно в одну сторінку показуємо числом — «…» на її місці нічого не економить
    if (prev !== undefined && page - prev === 2) items.push(prev + 1);
    else if (prev !== undefined && page - prev > 2) items.push("gap");
    items.push(page);
  }
  return items;
}
