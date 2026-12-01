"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { type CatalogFilters, toSearchParams } from "@/lib/catalog/params";

/**
 * Зміна фільтрів = новий URL (router.replace без прокрутки): сторінка перерендериться на сервері,
 * посилання можна скопіювати, «назад» повертає попередній стан.
 * Будь-яка зміна фільтра скидає пагінацію на першу сторінку.
 */
export function useCatalogUrl(filters: CatalogFilters) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const update = (patch: Partial<CatalogFilters>) => {
    const qs = toSearchParams({ ...filters, ...patch, page: 1 });
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  return { update, isPending };
}
