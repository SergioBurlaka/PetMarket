"use client";

// Спільний стан фільтрів для панелі (десктоп і мобільна), сортування й кнопки «Фільтри (N)».
// Джерело правди — URL (серверні пропси), але поки навігація йде, показуємо оптимістичний стан:
// кліки відгукуються одразу, а кожна наступна дія будується від накопиченого стану,
// а не від застарілих пропсів (два швидкі кліки по брендах не затирають один одного).

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useOptimistic, useRef, useTransition } from "react";

import { type CatalogFilters, toSearchParams } from "@/lib/catalog/params";

type Patch = Partial<CatalogFilters>;

type CatalogState = {
  filters: CatalogFilters;
  /** Змінити фільтри: новий URL (запис в історії, без прокрутки), сторінка — знову перша */
  update: (patch: Patch) => void;
  isPending: boolean;
};

const Ctx = createContext<CatalogState | null>(null);

// Будь-яка зміна фільтра скидає пагінацію на першу сторінку
const applyPatch = (state: CatalogFilters, patch: Patch): CatalogFilters => ({ ...state, ...patch, page: 1 });

export function CatalogStateProvider({ filters, children }: { filters: CatalogFilters; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [optimistic, addPatch] = useOptimistic(filters, applyPatch);

  // Найсвіжіший стан для відкладених викликів (debounce ціни), що «пам'ятають» старий рендер
  const latest = useRef(optimistic);
  useLayoutEffect(() => {
    latest.current = optimistic;
  }, [optimistic]);

  const update = useCallback(
    (patch: Patch) => {
      const next = applyPatch(latest.current, patch);
      latest.current = next;
      const qs = toSearchParams(next);
      // push, а не replace: «назад» у браузері повертає попередній стан фільтрів
      startTransition(() => {
        addPatch(patch);
        router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [addPatch, pathname, router],
  );

  const value = useMemo(() => ({ filters: optimistic, update, isPending }), [optimistic, update, isPending]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalogState(): CatalogState {
  const state = useContext(Ctx);
  if (!state) throw new Error("useCatalogState: потрібен <CatalogStateProvider>");
  return state;
}
