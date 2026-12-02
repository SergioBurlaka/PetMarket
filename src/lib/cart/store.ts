"use client";

// Кошик у localStorage («mps-cart-v1») для клієнтських компонентів: шапка, сторінка товару, картки.
// Синхронізація між вкладками — через подію storage (src/lib/localStore.ts).

import { useSyncExternalStore } from "react";

import { createLocalStore } from "../localStore";
import { addItem, type Cart, type CartItem, EMPTY_CART, parseCart, removeItem, serializeCart, setQuantity } from "./cart";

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

/** Довільна зміна кошика чистою функцією з ./cart.ts */
export const updateCart = (fn: (cart: Cart) => Cart): void => store.update(fn);

export const removeFromCart = (sku: string): void => store.update((cart) => removeItem(cart, sku));

/** Кількість (шт) або вага (г) позиції — у межах її правил */
export const setCartAmount = (sku: string, amount: number): void => store.update((cart) => setQuantity(cart, sku, amount));

/** Порожній кошик; інші вкладки отримають подію storage й теж очистяться */
export const clearCart = (): void => store.update(() => EMPTY_CART);

const noopSubscribe = () => () => {};

/**
 * false під час серверного рендеру й гідратації, true — у браузері. Сторінки кошика до гідратації показують
 * заглушку, а не «кошик порожній» (серверний знімок кошика завжди порожній).
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
