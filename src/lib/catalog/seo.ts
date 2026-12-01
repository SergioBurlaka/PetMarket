// SEO сторінок каталогу: заголовок, опис, canonical і robots. Чисті функції — тестуються без Next.

import { type CatalogFilters, DEFAULT_SORT, hasActiveFilters } from "./params";

export type CatalogSeo = {
  title: string;
  description: string;
  /** Шлях без фільтрів, але з ?page=N для N > 1 */
  canonical: string;
  /** Сторінки з фільтрами чи сортуванням — дублікати canonical: не індексувати, але йти за посиланнями */
  index: boolean;
};

export function catalogSeo({ name, basePath, filters }: { name: string; basePath: string; filters: CatalogFilters }): CatalogSeo {
  const narrowed = hasActiveFilters(filters) || filters.sort !== DEFAULT_SORT;

  return {
    title: `${name} — купити в Запоріжжі | My Pets Shop`,
    description: `${name} у зоомагазині My Pets Shop: самовивіз з 3 магазинів у Запоріжжі або доставка Новою Поштою по Україні.`,
    canonical: filters.page > 1 ? `${basePath}?page=${filters.page}` : basePath,
    index: !narrowed,
  };
}
