// Сторінка каталогу (макет #artboard-Catalog): хлібні крихти, заголовок з кількістю,
// навігація підкатегорій, фільтри зліва, активні фільтри + сортування, сітка, пагінація, порожній стан.
// Спільна для /catalog, /catalog/[...slug], /[animal] і пошуку /search.

import Link from "next/link";

import { type CatalogFilters as Filters, hasActiveFilters } from "@/lib/catalog/params";
import { productsCount } from "@/lib/catalog/text";
import { toneAt } from "@/lib/homeView";
import type { CatalogData } from "@/lib/queries/catalog";
import type { SiteView } from "@/lib/queries/site";

import { Icon } from "../Icon";
import { ProductCard } from "../ProductCard";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { CatalogFilters } from "./CatalogFilters";
import { CatalogStateProvider } from "./CatalogState";
import { FiltersDialog } from "./FiltersDialog";
import { ActiveFilters, Pagination } from "./ResultsNav";
import { SortSelect } from "./SortSelect";

type CatalogViewProps = {
  title: React.ReactNode;
  breadcrumbs: Crumb[];
  /** Шлях сторінки без query — база для посилань фільтрів і пагінації */
  basePath: string;
  /** Куди веде «Скинути фільтри»; за замовчуванням basePath (пошук — зі збереженим ?q) */
  resetHref?: string;
  filters: Filters;
  data: CatalogData;
  phone: SiteView["phone"];
  /** Чипи підкатегорій або плитки категорій тварини */
  subnav?: React.ReactNode;
  /** Свій порожній стан, коли товарів нема без фільтрів (пошук «нічого не знайшли») */
  emptyState?: React.ReactNode;
};

export function CatalogView({ title, breadcrumbs, basePath, resetHref = basePath, filters, data, phone, subnav, emptyState }: CatalogViewProps) {
  const filtersPanel = <CatalogFilters brands={data.brands} animals={data.animals} resetHref={resetHref} />;
  const filtered = hasActiveFilters(filters);

  // Нічого не знайдено без фільтрів — свій порожній стан замість фільтрів і сітки:
  // звужувати нічого, а панель з нулями лише заважає
  if (data.total === 0 && !filtered && emptyState) {
    return (
      <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
        <Breadcrumbs items={breadcrumbs} />
        <CatalogHeading title={title} total={data.total} />
        {emptyState}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
      <Breadcrumbs items={breadcrumbs} />
      <CatalogHeading title={title} total={data.total} />
      {subnav}

      {/* Панель (і в діалозі), сортування й «Фільтри (N)» ділять один оптимістичний стан */}
      <CatalogStateProvider filters={filters}>
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
          <aside aria-label="Фільтри" className="hidden w-[280px] shrink-0 lg:block">
            {filtersPanel}
          </aside>

          <section aria-label="Товари" className="flex min-w-0 flex-1 flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <FiltersDialog>{filtersPanel}</FiltersDialog>
                <ActiveFilters animals={data.animals} brands={data.brands} />
              </div>
              <SortSelect />
            </div>

            {data.products.length > 0 ? (
              <>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
                  {data.products.map((product, i) => (
                    <li key={product.id}>
                      <ProductCard product={product} tone={toneAt(i)} imageSizes="(min-width: 1280px) 260px, (min-width: 768px) 30vw, 50vw" />
                    </li>
                  ))}
                </ul>
                <Pagination basePath={basePath} totalPages={data.totalPages} />
              </>
            ) : (
              <EmptyState filtered={filtered} resetHref={resetHref} phone={phone} />
            )}
          </section>
        </div>
      </CatalogStateProvider>
    </main>
  );
}

function CatalogHeading({ title, total }: { title: React.ReactNode; total: number }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1 pb-6 pt-1">
      <h1 className="text-[32px] font-bold tracking-[-0.5px] [overflow-wrap:anywhere] sm:text-[40px]">{title}</h1>
      {/* «0 товарів» нічого не додає до порожнього стану під заголовком */}
      {total > 0 && <span className="text-base text-subtle">{productsCount(total)}</span>}
    </div>
  );
}

function EmptyState({ filtered, resetHref, phone }: { filtered: boolean; resetHref: string; phone: SiteView["phone"] }) {
  return (
    <section aria-live="polite" className="flex flex-wrap items-center gap-8 rounded-[28px] border border-line p-8 sm:p-10">
      <span className="flex size-24 shrink-0 items-center justify-center rounded-[28px] bg-lavender text-navy">
        <Icon name="search" size={44} strokeWidth={1.6} />
      </span>
      <div className="flex flex-[1_1_320px] flex-col gap-2.5">
        <h2 className="text-[26px] font-bold">{filtered ? "За цими фільтрами товарів немає" : "Тут поки немає товарів"}</h2>
        <p className="leading-normal text-ink-soft">
          {filtered ? "Спробуйте прибрати частину фільтрів." : "Товари в цьому розділі скоро з'являться."}
          {phone && " Або зателефонуйте нам — підберемо й привеземо в магазин під замовлення."}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {filtered && (
          <Link href={resetHref} scroll={false} className="flex h-[50px] items-center rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
            Скинути фільтри
          </Link>
        )}
        {phone && (
          <a href={phone.href} className="flex h-[50px] items-center gap-2 rounded-full bg-pink px-6 font-semibold text-navy hover:bg-pink/80">
            <Icon name="phone" size={18} />
            Зателефонувати
          </a>
        )}
      </div>
    </section>
  );
}
