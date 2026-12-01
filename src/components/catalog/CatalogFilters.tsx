"use client";

// Панель фільтрів каталогу (макет #artboard-Catalog). Стан — лише в URL: компонент читає
// поточні фільтри з пропсів і на кожну зміну оновлює URL (useCatalogUrl).

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { BRANDS_VISIBLE, unitLabels } from "@/config/catalog";
import type { FacetOption } from "@/lib/catalog/facets";
import { type CatalogFilters as Filters, hasActiveFilters, kopiykyToUahParam } from "@/lib/catalog/params";
import { uahToKopiyky } from "@/lib/money";

import { Icon } from "../Icon";
import { useCatalogUrl } from "./useCatalogUrl";

type CatalogFiltersProps = {
  filters: Filters;
  brands: FacetOption[];
  /** Порожньо — групу «Тварина» не показуємо (сторінка тварини) */
  animals: FacetOption[];
  /** Куди веде «Скинути»: сторінка без фільтрів */
  resetHref: string;
};

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export function CatalogFilters({ filters, brands, animals, resetHref }: CatalogFiltersProps) {
  const { update, isPending } = useCatalogUrl(filters);

  return (
    <div aria-busy={isPending} className="flex flex-col">
      <div className="flex items-center justify-between pb-1.5">
        <h2 className="text-xl font-bold">Фільтри</h2>
        {hasActiveFilters(filters) && (
          <Link href={resetHref} replace scroll={false} className="text-sm font-semibold text-coral-ink hover:underline">
            Скинути
          </Link>
        )}
      </div>

      {animals.length > 0 && (
        <FilterGroup title="Тварина">
          <div className="flex flex-wrap gap-2">
            {animals.map((a) => {
              const active = filters.animals.includes(a.slug);
              return (
                <button
                  key={a.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ animals: toggle(filters.animals, a.slug) })}
                  className={`h-[38px] rounded-full px-3.5 text-sm font-semibold transition ${
                    active ? "bg-navy text-white" : "border border-line-strong bg-white text-navy hover:border-navy"
                  }`}
                >
                  {a.name}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {brands.length > 0 && (
        <FilterGroup title="Бренд">
          <BrandList brands={brands} selected={filters.brands} onToggle={(slug) => update({ brands: toggle(filters.brands, slug) })} />
        </FilterGroup>
      )}

      <FilterGroup title="Як продається">
        <div className="flex flex-wrap gap-2">
          {(["piece", "kg"] as const).map((unit) => {
            const active = filters.unit === unit;
            return (
              <button
                key={unit}
                type="button"
                aria-pressed={active}
                onClick={() => update({ unit: active ? null : unit })}
                className={`h-[38px] rounded-full px-3.5 text-sm font-semibold transition ${
                  active ? "bg-navy text-white" : "border border-line-strong bg-white text-navy hover:border-navy"
                }`}
              >
                {unitLabels[unit]}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title="Ціна, ₴">
        <PriceRange from={filters.priceFrom} to={filters.priceTo} onChange={(priceFrom, priceTo) => update({ priceFrom, priceTo })} />
      </FilterGroup>

      <FilterGroup title="Наявність">
        <label className="flex min-h-9 cursor-pointer items-center gap-3 text-[15px]">
          <input
            type="checkbox"
            role="switch"
            checked={filters.inStock}
            onChange={(e) => update({ inStock: e.target.checked })}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative inline-block h-[26px] w-11 shrink-0 rounded-full bg-line-control transition peer-checked:bg-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy [&>span]:transition peer-checked:[&>span]:translate-x-[18px]"
          >
            <span className="absolute left-[3px] top-[3px] size-5 rounded-full bg-white" />
          </span>
          Лише в наявності
        </label>
      </FilterGroup>
    </div>
  );
}

/** Група, що згортається: <details> — доступно з клавіатури без JS */
function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="group border-b border-line py-[18px]">
      <summary className="flex cursor-pointer list-none items-center justify-between pb-3 text-base font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="chevron" size={16} strokeWidth={2} className="rotate-90 text-subtle transition group-open:-rotate-90" />
      </summary>
      {children}
    </details>
  );
}

function BrandList({ brands, selected, onToggle }: { brands: FacetOption[]; selected: string[]; onToggle: (slug: string) => void }) {
  const [showAll, setShowAll] = useState(false);
  // Вибрані бренди видно завжди, навіть якщо вони за межею «перших 5»
  const visible = showAll ? brands : brands.filter((b, i) => i < BRANDS_VISIBLE || selected.includes(b.slug));

  return (
    <div className="flex flex-col gap-1">
      {visible.map((b) => {
        const checked = selected.includes(b.slug);
        return (
          <label key={b.slug} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[15px]">
            <input type="checkbox" checked={checked} onChange={() => onToggle(b.slug)} className="peer sr-only" />
            <span
              aria-hidden="true"
              className="flex size-5 shrink-0 items-center justify-center rounded-md border-2 border-line-control bg-white text-white peer-checked:border-navy peer-checked:bg-navy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy"
            >
              {checked && <Icon name="check" size={14} strokeWidth={3} />}
            </span>
            <span className="flex-1">{b.name}</span>
            <span className="text-[13px] text-subtle">{b.count}</span>
          </label>
        );
      })}
      {brands.length > BRANDS_VISIBLE && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="self-start py-1 text-sm font-semibold text-navy hover:underline">
          {showAll ? "Згорнути" : `Показати всі ${brands.length}`}
        </button>
      )}
    </div>
  );
}

const toInput = (kopiyky: number | null) => (kopiyky === null ? "" : kopiykyToUahParam(kopiyky));

/** Поле в гривнях → копійки; порожнє чи некоректне — без межі */
const toKopiyky = (value: string): number | null => {
  const uah = Number(value.replace(",", "."));
  return value.trim() && Number.isFinite(uah) && uah >= 0 ? uahToKopiyky(uah) : null;
};

const PRICE_DEBOUNCE_MS = 500;

/** Ціна від–до: застосовується через ~500 мс після введення, по Enter або при виході з поля */
function PriceRange({ from, to, onChange }: { from: number | null; to: number | null; onChange: (from: number | null, to: number | null) => void }) {
  const id = useId();
  const [values, setValues] = useState({ from: toInput(from), to: toInput(to) });
  const [synced, setSynced] = useState({ from, to });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // URL змінився ззовні (чип «×», «Скинути», «назад») — оновити поля під час рендера,
  // без ефекту й без перемонтування (фокус у полі не губиться)
  if (synced.from !== from || synced.to !== to) {
    setSynced({ from, to });
    setValues({ from: toInput(from), to: toInput(to) });
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = (next = values) => {
    clearTimeout(timer.current);
    const nextFrom = toKopiyky(next.from);
    const nextTo = toKopiyky(next.to);
    if (nextFrom !== from || nextTo !== to) onChange(nextFrom, nextTo);
  };

  const change = (key: "from" | "to", value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(next), PRICE_DEBOUNCE_MS);
  };

  const field = (key: "from" | "to", label: string) => (
    <label htmlFor={`${id}-${key}`} className="flex flex-1 flex-col gap-1 text-xs text-subtle">
      {label}
      <input
        id={`${id}-${key}`}
        type="number"
        inputMode="decimal"
        min={0}
        value={values[key]}
        onChange={(e) => change(key, e.target.value)}
        onBlur={() => apply()}
        onKeyDown={(e) => e.key === "Enter" && apply()}
        className="h-[42px] w-full min-w-0 rounded-xl border border-line-strong px-3 text-[15px] text-ink focus:border-navy focus:outline-none"
      />
    </label>
  );

  return (
    <div className="flex items-center gap-2">
      {field("from", "від")}
      <span aria-hidden="true" className="pt-[18px] text-subtle-2">
        —
      </span>
      {field("to", "до")}
    </div>
  );
}
