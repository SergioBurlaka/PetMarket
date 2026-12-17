"use client";

// Актуальні ціни й наявність для кошика: щойно в кошику з'являється артикул, про який ще не питали
// сервер, — питаємо (quoteCart) і оновлюємо кошик у localStorage. Спільне для /cart і /checkout.

import { useCallback, useEffect, useState } from "react";

import { quoteCart } from "@/app/(frontend)/cart/actions";
import { applyQuote, applyServerChanges, type Cart, type ServerLineChange } from "@/lib/cart/cart";
import { updateCart } from "@/lib/cart/store";

import type { IconName } from "../Icon";

export type CartQuote = {
  /** loading — є артикули, про які сервер ще не відповів; error — не вдалося спитати */
  status: "loading" | "ready" | "error";
  brands: ReadonlyMap<string, string | null>;
  /** sku → іконка заглушки фото (категорія першого рівня); до відповіді сервера — нема (лапка) */
  placeholderIcons: ReadonlyMap<string, IconName>;
  /** sku → ціна, яку покупець бачив до оновлення («Ціну оновлено») */
  priceChanged: ReadonlyMap<string, number>;
  /** Немає в продажу: не в сумі, оформлення заблоковане, доки не видалять */
  unavailable: ReadonlySet<string>;
  /** Застосувати зміни, з якими сервер відмовив в оформленні (cart_changed) */
  applyChanges: (changes: ServerLineChange[]) => void;
};

type State = {
  /** Артикули, про які сервер уже відповів */
  quoted: ReadonlySet<string>;
  /** Набір артикулів, запит про які не вдався */
  failedKey: string | null;
  brands: ReadonlyMap<string, string | null>;
  placeholderIcons: ReadonlyMap<string, IconName>;
  priceChanged: ReadonlyMap<string, number>;
  unavailable: ReadonlySet<string>;
};

const INITIAL: State = {
  quoted: new Set(),
  failedKey: null,
  brands: new Map(),
  placeholderIcons: new Map(),
  priceChanged: new Map(),
  unavailable: new Set(),
};

/** `active` — false до гідратації (серверний знімок кошика порожній) */
export function useCartQuote(cart: Cart, active: boolean): CartQuote {
  const [state, setState] = useState<State>(INITIAL);

  // Лише нові артикули: видалення позиції чи зміна кількості не повторюють запит
  const missing = cart.items.map((i) => i.sku).filter((sku) => !state.quoted.has(sku));
  const missingKey = missing.join("\n");

  useEffect(() => {
    if (!active || !missingKey) return;
    let cancelled = false;
    const skus = missingKey.split("\n");

    quoteCart(skus)
      .then((lines) => {
        if (cancelled) return;
        if (!lines) throw new Error("bad quote request");
        let result: ReturnType<typeof applyQuote> | null = null;
        updateCart((current) => {
          result = applyQuote(current, lines);
          return result.cart;
        });
        const applied = result as ReturnType<typeof applyQuote> | null;
        setState((prev) => ({
          quoted: new Set([...prev.quoted, ...skus]),
          failedKey: null,
          brands: new Map([...prev.brands, ...lines.flatMap((l) => (l.status === "ok" ? [[l.sku, l.brand] as const] : []))]),
          placeholderIcons: new Map([
            ...prev.placeholderIcons,
            ...lines.flatMap((l) => (l.status === "ok" ? [[l.sku, l.placeholderIcon] as const] : [])),
          ]),
          priceChanged: new Map([...prev.priceChanged, ...(applied?.priceChanged ?? [])]),
          unavailable: new Set([...[...prev.unavailable].filter((s) => !skus.includes(s)), ...(applied?.unavailable ?? [])]),
        }));
      })
      .catch(() => {
        if (!cancelled) setState((prev) => ({ ...prev, failedKey: missingKey }));
      });

    return () => {
      cancelled = true;
    };
  }, [active, missingKey]);

  const applyChanges = useCallback((changes: ServerLineChange[]) => {
    let before: Cart | null = null;
    updateCart((current) => {
      before = current;
      return applyServerChanges(current, changes);
    });
    const prices = new Map((before as Cart | null)?.items.map((i) => [i.sku, i.priceKopiyky]) ?? []);
    setState((prev) => ({
      ...prev,
      priceChanged: new Map([
        ...prev.priceChanged,
        ...changes.flatMap((c) => (c.change === "price" ? [[c.sku, prices.get(c.sku) ?? c.oldPriceKopiyky] as const] : [])),
      ]),
      unavailable: new Set([...prev.unavailable, ...changes.flatMap((c) => (c.change === "unavailable" ? [c.sku] : []))]),
    }));
  }, []);

  const status: CartQuote["status"] = !active
    ? "loading"
    : !missingKey
      ? "ready"
      : state.failedKey === missingKey
        ? "error"
        : "loading";

  return {
    status,
    brands: state.brands,
    placeholderIcons: state.placeholderIcons,
    priceChanged: state.priceChanged,
    unavailable: state.unavailable,
    applyChanges,
  };
}
