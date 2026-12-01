"use client";

// Фільтри на екранах < 1024px: кнопка «Фільтри (N)» відкриває бокову панель.
// Нативний <dialog> у модальному режимі: фокус лишається всередині, Esc закриває, решта сторінки inert.

import { useRef } from "react";

import { activeFilterCount } from "@/lib/catalog/params";

import { Icon } from "../Icon";
import { useCatalogState } from "./CatalogState";

export function FiltersDialog({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const activeCount = activeFilterCount(useCatalogState().filters);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex h-[42px] items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold text-navy hover:border-navy lg:hidden"
      >
        <Icon name="filter" size={16} strokeWidth={2} />
        {activeCount > 0 ? `Фільтри (${activeCount})` : "Фільтри"}
      </button>
      <dialog
        ref={dialog}
        aria-modal="true"
        aria-label="Фільтри"
        // Клік по затемненню (сам <dialog>, не його вміст) теж закриває
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-0 ml-auto h-dvh max-h-none w-[min(360px,100vw)] max-w-none bg-white p-0 backdrop:bg-ink/40 lg:hidden"
      >
        <div className="flex min-h-full flex-col px-5 pb-6 pt-4">
          <div className="flex justify-end">
            <button
              type="button"
              aria-label="Закрити фільтри"
              onClick={() => dialog.current?.close()}
              className="flex size-11 items-center justify-center rounded-full text-navy hover:bg-mist-strong"
            >
              <Icon name="close" size={20} strokeWidth={2} />
            </button>
          </div>
          {children}
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="mt-6 h-[50px] rounded-full bg-navy font-semibold text-white hover:bg-navy/90"
          >
            Показати товари
          </button>
        </div>
      </dialog>
    </>
  );
}
