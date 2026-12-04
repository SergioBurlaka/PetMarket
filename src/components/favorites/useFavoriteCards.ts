"use client";

// Картки для сторінки «Обране»: питаємо сервер лише про id, про які ще не питали (як useCartQuote) —
// прибирання серцем, «Повернути» чи очищення запиту не повторюють. Товари, яких сервер не повернув
// (видалені чи зняті з публікації), прибираються зі сховища, а покупець бачить плашку.

import { useCallback, useEffect, useState } from "react";

import { getFavoriteCards } from "@/app/(frontend)/favorites/actions";
import { removeFavorites } from "@/lib/favorites/store";
import type { ProductCardView } from "@/lib/productView";

export type FavoriteCardsState = {
  /** loading — є id, про які сервер ще не відповів; error — не вдалося спитати */
  status: "loading" | "ready" | "error";
  cards: ReadonlyMap<string, ProductCardView>;
  /** Скільки товарів прибрано, бо їх більше нема в продажу (для плашки); 0 — плашки нема */
  removedCount: number;
  dismissRemoved: () => void;
  retry: () => void;
};

type State = {
  asked: ReadonlySet<string>;
  cards: ReadonlyMap<string, ProductCardView>;
  /** Набір id, запит про які не вдався */
  failedKey: string | null;
  removedCount: number;
};

const INITIAL: State = { asked: new Set(), cards: new Map(), failedKey: null, removedCount: 0 };

/** `active` — false до гідратації (серверний знімок обраного порожній) */
export function useFavoriteCards(ids: string[], active: boolean): FavoriteCardsState {
  const [state, setState] = useState<State>(INITIAL);
  // Лічильник спроб: «Спробувати ще раз» перезапускає той самий запит
  const [attempt, setAttempt] = useState(0);

  const missingKey = ids.filter((id) => !state.asked.has(id)).join(",");

  useEffect(() => {
    if (!active || !missingKey) return;
    let cancelled = false;
    const requested = missingKey.split(",");

    getFavoriteCards(requested)
      .then((result) => {
        if (cancelled) return;
        if (!result) throw new Error("bad favorites request");
        const found = new Map(result.cards.map((card) => [card.id, card]));
        // Зниклими вважаємо все, чого сервер не повернув (і зіпсовані id, які він відкинув)
        const gone = requested.filter((id) => !found.has(id));
        if (gone.length > 0) removeFavorites(gone);
        setState((prev) => ({
          asked: new Set([...prev.asked, ...requested]),
          cards: new Map([...prev.cards, ...found]),
          failedKey: null,
          removedCount: prev.removedCount + gone.length,
        }));
      })
      .catch(() => {
        if (!cancelled) setState((prev) => ({ ...prev, failedKey: missingKey }));
      });

    return () => {
      cancelled = true;
    };
  }, [active, missingKey, attempt]);

  const dismissRemoved = useCallback(() => setState((prev) => ({ ...prev, removedCount: 0 })), []);
  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, failedKey: null }));
    setAttempt((n) => n + 1);
  }, []);

  const status: FavoriteCardsState["status"] = !active
    ? "loading"
    : !missingKey
      ? "ready"
      : state.failedKey === missingKey
        ? "error"
        : "loading";

  return { status, cards: state.cards, removedCount: state.removedCount, dismissRemoved, retry };
}
