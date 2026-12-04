"use client";

// Тост «Додано в кошик» — один на сайт (у layout), реагує на addToCart з будь-якої сторінки.
// Область aria-live є в DOM завжди: інакше скрінрідер не оголосить щойно доданий вміст.

import Link from "next/link";
import { useEffect, useState } from "react";

import type { CartItem } from "@/lib/cart/cart";
import { onCartAdded } from "@/lib/cart/store";
import { bindUnits } from "@/lib/format";
import { formatWeight } from "@/lib/weight";

import { Icon } from "./Icon";

/** Скільки тост висить, мс */
const TOAST_MS = 4000;

const describe = (item: CartItem) => {
  const amount = item.unit === "kg" ? formatWeight(item.grams) : item.packLabel;
  return bindUnits(amount ? `${item.title}, ${amount}` : item.title);
};

export function CartToast() {
  const [item, setItem] = useState<CartItem | null>(null);

  useEffect(() => onCartAdded(setItem), []);

  useEffect(() => {
    if (!item) return;
    const timer = setTimeout(() => setItem(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [item]);

  return (
    // На мобільному — над липкою кнопкою «У кошик» сторінки товару
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center lg:inset-x-auto lg:bottom-6 lg:right-6">
      {item && (
        <div className="pointer-events-auto flex w-full max-w-[400px] items-start gap-3 rounded-3xl bg-navy p-4 text-white shadow-popover">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-success">
            <Icon name="check" size={18} strokeWidth={2.4} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <strong className="text-[15px]">Додано в кошик</strong>
            <span className="truncate text-sm text-navy-text">{describe(item)}</span>
            <Link href="/cart" className="self-start text-sm font-semibold text-pink underline underline-offset-2 hover:no-underline">
              Перейти в кошик
            </Link>
          </span>
          <button
            type="button"
            aria-label="Закрити повідомлення"
            onClick={() => setItem(null)}
            // Зона натискання 44×44 (хрестик лишається 18px); від'ємні відступи — щоб тост не став більшим
            className="-mr-1 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-full text-navy-text hover:bg-navy-line hover:text-white"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
