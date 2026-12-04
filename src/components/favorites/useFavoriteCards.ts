"use client";

// Картки для сторінки «Обране»: питаємо сервер лише про id, про які ще не питали (як useCartQuote) —
// прибирання серцем, «Повернути» чи очищення запиту не повторюють. Товари, яких сервер не повернув
// (видалені чи зняті з публікації), прибираються зі сховища, а покупець бачить плашку.

import { useCallback, useEffect, useState } from "react";

import { getFavoriteCards } from "@/app/(frontend)/favorites/actions";
import { parseFavoriteIds } from "@/lib/favorites/favorites";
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
  /** Зниклі з останньої відповіді — прибираються зі сховища в ефекті, коли вони вже в asked */
  gone: readonly string[];
};

const INITIAL: State = { asked: new Set(), cards: new Map(), failedKey: null, removedCount: 0, gone: [] };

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
        // Зниклі — ті, що сервер не знайшов, і зіпсовані id, які він відкинув ще до запиту
        const valid = new Set(parseFavoriteIds(requested));
        const gone = [...requested.filter((id) => !valid.has(id)), ...result.missing];
        setState((prev) => ({
          asked: new Set([...prev.asked, ...requested]),
          cards: new Map([...prev.cards, ...result.cards.map((card) => [card.id, card] as const)]),
          failedKey: null,
          removedCount: prev.removedCount + gone.length,
          gone,
        }));
      })
      .catch(() => {
        if (!cancelled) setState((prev) => ({ ...prev, failedKey: missingKey }));
      });

    return () => {
      cancelled = true;
    };
  }, [active, missingKey, attempt]);

  // Окремим кроком, а не одразу у .then: зміна сховища рендерить синхронно, і рендер зі старим
  // asked побачив би «новий» набір id та повторив запит. Тут зниклі вже позначені запитаними.
  useEffect(() => {
    if (state.gone.length > 0) removeFavorites([...state.gone]);
  }, [state.gone]);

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
