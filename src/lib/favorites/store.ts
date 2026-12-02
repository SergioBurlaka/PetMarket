"use client";

// Обране в localStorage («mps-favorites-v1», масив id товарів). Той самий підхід, що й кошик.

import { useSyncExternalStore } from "react";

import { createLocalStore } from "../localStore";
import { parseFavorites, toggleFavorite } from "./favorites";

export const FAVORITES_STORAGE_KEY = "mps-favorites-v1";

const store = createLocalStore<string[]>({
  key: FAVORITES_STORAGE_KEY,
  empty: [],
  parse: parseFavorites,
  serialize: JSON.stringify,
});

/** Чи товар в обраному і перемикач; до гідратації — «не в обраному», як на сервері */
export function useFavorite(productId: string): [boolean, () => void] {
  const ids = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return [ids.includes(productId), () => store.update((list) => toggleFavorite(list, productId))];
}
