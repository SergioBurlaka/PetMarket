// Сторінка каталогу (макет #artboard-Catalog): хлібні крихти, заголовок з кількістю,
// навігація підкатегорій, фільтри зліва, активні фільтри + сортування, сітка, пагінація, порожній стан.
// Спільна для /catalog, /catalog/[...slug] і /[animal].

import Link from "next/link";

import { badgeLabels, unitLabels } from "@/config/catalog";
import { toneAt } from "@/lib/homeView";
import { type CatalogFilters as Filters, hasActiveFilters, toSearchParams } from "@/lib/catalog/params";
import { paginationItems, productsCount } from "@/lib/catalog/text";
import { formatPrice } from "@/lib/format";
import type { CatalogData } from "@/lib/queries/catalog";
import type { SiteView } from "@/lib/queries/site";

import { Icon } from "../Icon";
import { ProductCard } from "../ProductCard";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { CatalogFilters } from "./CatalogFilters";
import { CatalogStateProvider } from "./CatalogState";
import { FiltersDialog } from "./FiltersDialog";
import { SortSelect } from "./SortSelect";

type CatalogViewProps = {
  title: string;
  breadcrumbs: Crumb[];
  /** Шлях сторінки без query — база для посилань фільтрів і пагінації */
  basePath: string;
  filters: Filters;
  data: CatalogData;
  phone: SiteView["phone"];
  /** Чипи підкатегорій або плитки категорій тварини */
  subnav?: React.ReactNode;
};

const hrefWith = (basePath: string, filters: Filters) => {
  const qs = toSearchParams(filters);
  return qs ? `${basePath}?${qs}` : basePath;
};

export function CatalogView({ title, breadcrumbs, basePath, filters, data, phone, subnav }: CatalogViewProps) {
  const filtersPanel = <CatalogFilters brands={data.brands} animals={data.animals} resetHref={basePath} />;

  return (
    <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
      <Breadcrumbs items={breadcrumbs} />
      <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1 pb-6 pt-1">
        <h1 className="text-[32px] font-bold tracking-[-0.5px] sm:text-[40px]">{title}</h1>
        <span className="text-base text-subtle">{productsCount(data.total)}</span>
      </div>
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
                <ActiveFilters basePath={basePath} filters={filters} data={data} />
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
                <Pagination basePath={basePath} filters={filters} totalPages={data.totalPages} />
              </>
            ) : (
              <EmptyState filtered={hasActiveFilters(filters)} resetHref={basePath} phone={phone} />
            )}
          </section>
        </div>
      </CatalogStateProvider>
    </main>
  );
}

/** Активні фільтри чипами з «×»: кожен знімає лише себе */
function ActiveFilters({ basePath, filters, data }: { basePath: string; filters: Filters; data: CatalogData }) {
  const name = (options: { slug: string; name: string }[], slug: string) => options.find((o) => o.slug === slug)?.name ?? slug;
  const price =
    filters.priceFrom !== null && filters.priceTo !== null
      ? `${formatPrice(filters.priceFrom)} – ${formatPrice(filters.priceTo)}`
      : filters.priceFrom !== null
        ? `від ${formatPrice(filters.priceFrom)}`
        : filters.priceTo !== null
          ? `до ${formatPrice(filters.priceTo)}`
          : null;

  const chips: { label: string; without: Partial<Filters> }[] = [
    ...filters.animals.map((slug) => ({ label: name(data.animals, slug), without: { animals: filters.animals.filter((a) => a !== slug) } })),
    ...filters.brands.map((slug) => ({ label: name(data.brands, slug), without: { brands: filters.brands.filter((b) => b !== slug) } })),
    ...(filters.unit ? [{ label: unitLabels[filters.unit], without: { unit: null } }] : []),
    ...(price ? [{ label: `Ціна ${price}`, without: { priceFrom: null, priceTo: null } }] : []),
    ...(filters.inStock ? [{ label: "Лише в наявності", without: { inStock: false } }] : []),
    ...(filters.badge ? [{ label: badgeLabels[filters.badge], without: { badge: null } }] : []),
  ];
  if (chips.length === 0) return null;

  return (
    <>
      <span className="hidden text-sm text-muted sm:inline">Обрано:</span>
      <ul className="flex flex-wrap gap-2">
        {chips.map(({ label, without }) => (
          <li key={label} className="flex h-[34px] items-center gap-1.5 rounded-full bg-lavender pl-3.5 pr-1 text-sm font-semibold text-navy">
            {label}
            <Link
              href={hrefWith(basePath, { ...filters, ...without, page: 1 })}
              scroll={false}
              aria-label={`Прибрати фільтр «${label}»`}
              className="flex size-[26px] items-center justify-center rounded-full hover:bg-lavender-line"
            >
              <Icon name="close" size={14} strokeWidth={2} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function Pagination({ basePath, filters, totalPages }: { basePath: string; filters: Filters; totalPages: number }) {
  const items = paginationItems(filters.page, totalPages);
  if (items.length === 0) return null;

  const base = "flex h-11 min-w-11 items-center justify-center rounded-full px-3 font-semibold";
  return (
    <nav aria-label="Сторінки" className="flex justify-center pt-4">
      <ul className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <li key={item === "gap" ? `gap-${i}` : item}>
            {item === "gap" ? (
              <span aria-hidden="true" className={`${base} text-subtle`}>
                …
              </span>
            ) : item === filters.page ? (
              <span aria-current="page" className={`${base} bg-navy text-white`}>
                {item}
              </span>
            ) : (
              <Link
                href={hrefWith(basePath, { ...filters, page: item })}
                aria-label={`Сторінка ${item}`}
                className={`${base} border border-line-strong bg-white text-navy hover:border-navy`}
              >
                {item}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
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
