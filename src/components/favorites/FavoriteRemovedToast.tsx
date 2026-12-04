"use client";

// Тост «Прибрано з обраного · Повернути» на сторінці «Обране» — стиль як у CartToast.
// Кнопка серця зникає разом із карткою, тож фокус переходить на «Повернути»; коли тост закривається
// з фокусом усередині — фокус іде на заголовок сторінки (onFocusLost), а не губиться в body.

import { useEffect, useEffectEvent, useRef } from "react";

import { favoritesTexts } from "@/config/favorites";
import { bindUnits } from "@/lib/format";

import { Icon } from "../Icon";

/** Скільки тост висить, мс: довше, ніж «Додано в кошик», — тут є дія */
const TOAST_MS = 6000;

export type RemovedFavorite = { id: string; index: number; title: string };

type FavoriteRemovedToastProps = {
  item: RemovedFavorite | null;
  onUndo: (item: RemovedFavorite) => void;
  onClose: () => void;
  onFocusLost: () => void;
};

export function FavoriteRemovedToast({ item, onUndo, onClose, onFocusLost }: FavoriteRemovedToastProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);

  // Закрити й, якщо фокус був у тості, повернути його на сторінку
  const close = () => {
    const hadFocus = boxRef.current?.contains(document.activeElement) ?? false;
    onClose();
    if (hadFocus) onFocusLost();
  };
  const closeOnTimeout = useEffectEvent(close);

  useEffect(() => {
    if (!item) return;
    undoRef.current?.focus();
    const timer = setTimeout(closeOnTimeout, TOAST_MS);
    return () => clearTimeout(timer);
  }, [item]);

  return (
    // Від lg — вище за CartToast (той у правому нижньому куті): «У кошик» з картки не накриє «Повернути».
    // На мобільному CartToast і так вище (bottom-24)
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-6 z-40 flex justify-center lg:inset-x-auto lg:bottom-40 lg:right-6">
      {item && (
        <div
          ref={boxRef}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
          className="pointer-events-auto flex w-full max-w-[440px] items-center gap-3 rounded-3xl bg-navy p-3 pl-4 text-white shadow-popover"
        >
          <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-white text-coral sm:flex">
            <Icon name="heart" size={18} strokeWidth={2} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <strong className="text-[15px]">{favoritesTexts.removedToast}</strong>
            <span className="truncate text-sm text-navy-text">{bindUnits(item.title)}</span>
          </span>
          <button
            ref={undoRef}
            type="button"
            onClick={() => onUndo(item)}
            className="h-11 shrink-0 rounded-full bg-white px-4 text-sm font-bold text-navy hover:bg-pink-soft"
          >
            {favoritesTexts.undo}
          </button>
          <button
            type="button"
            aria-label="Закрити повідомлення"
            onClick={close}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-navy-text hover:bg-navy-line hover:text-white"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
