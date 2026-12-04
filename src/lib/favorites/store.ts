"use client";

// Обране в localStorage («mps-favorites-v1», масив id товарів). Той самий підхід, що й кошик:
// зміна в іншій вкладці приходить подією storage (createLocalStore) — сторінка й лічильник оновлюються.

import { useSyncExternalStore } from "react";

import { createLocalStore } from "../localStore";
import { insertFavoriteAt, parseFavorites, toggleFavorite } from "./favorites";

export const FAVORITES_STORAGE_KEY = "mps-favorites-v1";

const store = createLocalStore<string[]>({
  key: FAVORITES_STORAGE_KEY,
  empty: [],
  parse: parseFavorites,
  serialize: JSON.stringify,
});

/** Увесь список (від найстарішого до найновішого); до гідратації — порожній, як на сервері */
export function useFavorites(): string[] {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

/** Чи товар в обраному і перемикач; до гідратації — «не в обраному», як на сервері */
export function useFavorite(productId: string): [boolean, () => void] {
  const ids = useFavorites();
  return [ids.includes(productId), () => store.update((list) => toggleFavorite(list, productId))];
}

/** Прибрати кілька (товари, яких більше немає в продажу) */
export function removeFavorites(ids: string[]): void {
  const gone = new Set(ids);
  store.update((list) => list.filter((id) => !gone.has(id)));
}

export function clearFavorites(): void {
  store.update(() => []);
}

/** «Повернути» в тості: товар стає на своє колишнє місце в списку */
export function restoreFavorite(id: string, index: number): void {
  store.update((list) => insertFavoriteAt(list, id, index));
}

/** Позиція товару в списку (порядок сховища) — щоб «Повернути» поставило його туди ж; нема — -1 */
export const favoriteIndex = (id: string): number => store.getSnapshot().indexOf(id);
