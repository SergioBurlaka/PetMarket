"use client";

import { useId } from "react";

import { sortLabels } from "@/config/catalog";
import { type CatalogSort, SORTS } from "@/lib/catalog/params";

import { Icon } from "../Icon";
import { useCatalogState } from "./CatalogState";

export function SortSelect() {
  const id = useId();
  const { filters, update } = useCatalogState();

  return (
    <div className="flex items-center gap-2.5 text-sm text-muted">
      <label htmlFor={id} className="hidden sm:inline">
        Сортувати:
      </label>
      {/* Кільце фокусу — на круглій обгортці, а не на самому select */}
      <span className="relative flex h-[42px] items-center rounded-full border border-line-strong focus-within:border-navy has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy">
        <select
          id={id}
          aria-label="Сортування"
          value={filters.sort}
          onChange={(e) => update({ sort: e.target.value as CatalogSort })}
          className="h-full cursor-pointer appearance-none rounded-full bg-transparent pl-4 pr-9 text-sm font-semibold text-navy outline-none max-md:text-base"
        >
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {sortLabels[sort]}
            </option>
          ))}
        </select>
        <Icon name="chevron" size={16} strokeWidth={2} className="pointer-events-none absolute right-3.5 rotate-90 text-navy" />
      </span>
    </div>
  );
}
