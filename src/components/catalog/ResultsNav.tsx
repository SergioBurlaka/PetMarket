"use client";

// Активні фільтри й пагінація — з того самого оптимістичного стану, що й панель фільтрів:
// «×» на чипі, натиснутий до відповіді сервера, не губить щойно вибраний фільтр.

import Link from "next/link";

import { badgeLabels, unitLabels } from "@/config/catalog";
import type { FacetOption } from "@/lib/catalog/facets";
import { type CatalogFilters, toSearchParams } from "@/lib/catalog/params";
import { paginationItems } from "@/lib/catalog/text";
import { formatPrice } from "@/lib/format";

import { Icon } from "../Icon";
import { useCatalogState } from "./CatalogState";

const nameOf = (options: FacetOption[], slug: string) => options.find((o) => o.slug === slug)?.name ?? slug;

function priceLabel({ priceFrom, priceTo }: CatalogFilters): string | null {
  if (priceFrom !== null && priceTo !== null) return `${formatPrice(priceFrom)} – ${formatPrice(priceTo)}`;
  if (priceFrom !== null) return `від ${formatPrice(priceFrom)}`;
  if (priceTo !== null) return `до ${formatPrice(priceTo)}`;
  return null;
}

/** Активні фільтри чипами з «×»: кожен знімає лише себе */
export function ActiveFilters({ animals, brands }: { animals: FacetOption[]; brands: FacetOption[] }) {
  const { filters, update } = useCatalogState();
  const price = priceLabel(filters);

  const chips: { label: string; without: Partial<CatalogFilters> }[] = [
    ...filters.animals.map((slug) => ({ label: nameOf(animals, slug), without: { animals: filters.animals.filter((a) => a !== slug) } })),
    ...filters.brands.map((slug) => ({ label: nameOf(brands, slug), without: { brands: filters.brands.filter((b) => b !== slug) } })),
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
          <li
            key={label}
            className="flex h-[34px] items-center gap-1.5 rounded-full bg-lavender pl-3.5 pr-1 text-sm font-semibold text-navy pointer-coarse:h-11"
          >
            {label}
            {/* На сенсорному екрані кружок лишається 26px, а зона дотику — 44×44 (невидимий ::before) */}
            <button
              type="button"
              onClick={() => update(without)}
              aria-label={`Прибрати фільтр «${label}»`}
              className="relative flex size-[26px] items-center justify-center rounded-full hover:bg-lavender-line pointer-coarse:before:absolute pointer-coarse:before:-inset-[9px] pointer-coarse:before:content-['']"
            >
              <Icon name="close" size={14} strokeWidth={2} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Pagination({ basePath, totalPages }: { basePath: string; totalPages: number }) {
  const { filters } = useCatalogState();
  const items = paginationItems(filters.page, totalPages);
  if (items.length === 0) return null;

  const href = (page: number) => {
    const qs = toSearchParams({ ...filters, page });
    return qs ? `${basePath}?${qs}` : basePath;
  };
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
                href={href(item)}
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
