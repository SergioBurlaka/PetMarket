"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { type CatalogFilters, toSearchParams } from "@/lib/catalog/params";

/**
 * Зміна фільтрів = новий URL (router.push без прокрутки): сторінка перерендериться на сервері,
 * посилання можна скопіювати. push, а не replace: кожна зміна — запис в історії,
 * тож «назад» у браузері повертає попередній стан фільтрів, а не виводить з каталогу.
 * Будь-яка зміна фільтра скидає пагінацію на першу сторінку.
 */
export function useCatalogUrl(filters: CatalogFilters) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const update = (patch: Partial<CatalogFilters>) => {
    const qs = toSearchParams({ ...filters, ...patch, page: 1 });
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  return { update, isPending };
}
