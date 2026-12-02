"use client";

// Кошик у localStorage («mps-cart-v1») для клієнтських компонентів: шапка, сторінка товару, картки.
// Синхронізація між вкладками — через подію storage (src/lib/localStore.ts).

import { useSyncExternalStore } from "react";

import { createLocalStore } from "../localStore";
import { addItem, type Cart, type CartItem, EMPTY_CART, parseCart, serializeCart } from "./cart";

export const CART_STORAGE_KEY = "mps-cart-v1";

const store = createLocalStore<Cart>({ key: CART_STORAGE_KEY, empty: EMPTY_CART, parse: parseCart, serialize: serializeCart });

/** Поточний кошик; до гідратації — порожній (як на сервері), тож помилки гідратації немає */
export function useCart(): Cart {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

type AddedListener = (item: CartItem) => void;
const addedListeners = new Set<AddedListener>();

/** Підписка на «додано в кошик» — для тосту */
export function onCartAdded(listener: AddedListener): () => void {
  addedListeners.add(listener);
  return () => addedListeners.delete(listener);
}

export function addToCart(item: CartItem): void {
  store.update((cart) => addItem(cart, item));
  addedListeners.forEach((l) => l(item));
}
