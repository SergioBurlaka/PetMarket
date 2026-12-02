// Що браузер пам'ятає після оформлення:
// - ім'я й телефон (localStorage «mps-checkout-v1») — підставити в наступне замовлення;
// - коротке підсумкове замовлення (sessionStorage «mps-last-order») — лише для сторінки подяки в цій вкладці.
// Сервер замовлення за номером не віддає: номери послідовні, інакше чужі дані можна було б перебрати.

import type { OrderSummary } from "./createOrder";

export const CONTACTS_STORAGE_KEY = "mps-checkout-v1";
export const LAST_ORDER_STORAGE_KEY = "mps-last-order";

export type SavedContacts = { name: string; phone: string };

export const EMPTY_CONTACTS: SavedContacts = { name: "", phone: "" };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export function parseContacts(raw: string | null): SavedContacts {
  if (!raw) return EMPTY_CONTACTS;
  try {
    const data = JSON.parse(raw) as Record<string, unknown> | null;
    return { name: text(data?.name, 60), phone: text(data?.phone, 40) };
  } catch {
    return EMPTY_CONTACTS;
  }
}

/** Підсумок замовлення зі сховища; зіпсований чи чужий формат — null (сторінка покаже загальний текст) */
export function parseLastOrder(raw: string | null): OrderSummary | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown> | null;
    if (!d || typeof d.orderNumber !== "string" || !/^\d{4}-\d{6}$/.test(d.orderNumber)) return null;
    if (d.deliveryMethod !== "pickup" && d.deliveryMethod !== "nova_poshta") return null;
    const optional = (v: unknown) => (typeof v === "string" && v ? v : null);
    return {
      orderNumber: d.orderNumber,
      phoneMasked: typeof d.phoneMasked === "string" ? d.phoneMasked : "",
      deliveryMethod: d.deliveryMethod,
      npCity: optional(d.npCity),
      npWarehouse: optional(d.npWarehouse),
      npPoint: optional(d.npPoint),
      storeAddress: optional(d.storeAddress),
    };
  } catch {
    return null;
  }
}

/** Безпечний доступ до сховища: приватний режим чи заблоковані cookies — просто нічого не зберігаємо */
function session(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function saveLastOrder(order: OrderSummary): void {
  try {
    session()?.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch {
    // Немає місця чи доступу — сторінка подяки покаже загальний текст
  }
}

export function readLastOrder(): OrderSummary | null {
  try {
    return parseLastOrder(session()?.getItem(LAST_ORDER_STORAGE_KEY) ?? null);
  } catch {
    return null;
  }
}
