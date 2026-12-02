// Що браузер пам'ятає після оформлення:
// - ім'я, телефон і останній вибір Нової Пошти (localStorage «mps-checkout-v1») — підставити в наступне замовлення;
// - коротке підсумкове замовлення (sessionStorage «mps-last-order») — лише для сторінки подяки в цій вкладці.
// Сервер замовлення за номером не віддає: номери послідовні, інакше чужі дані можна було б перебрати.

import { z } from "zod";

import { NP_REF_PATTERN } from "../novaPoshta/query";
import type { OrderSummary } from "./createOrder";

export const CONTACTS_STORAGE_KEY = "mps-checkout-v1";
export const LAST_ORDER_STORAGE_KEY = "mps-last-order";

const npRef = z.string().regex(NP_REF_PATTERN);
const shortText = z.string().min(1).max(200);

// Останній вибір Нової Пошти — підставляється в наступне оформлення (дані могли зіпсувати руками)
const savedNpSchema = z.object({
  city: z.object({
    ref: npRef,
    name: shortText,
    area: z.string().max(100),
    region: z.string().max(100).optional(),
    type: z.string().max(20),
  }),
  kind: z.enum(["branch", "postomat"]),
  warehouse: z
    .object({
      ref: npRef,
      number: z.string().max(20),
      kind: z.enum(["branch", "postomat"]),
      shortAddress: z.string().max(200),
      description: shortText,
      maxWeightKg: z.number().positive().optional(),
    })
    .nullable(),
});

export type SavedNovaPoshta = z.output<typeof savedNpSchema>;

export type SavedContacts = { name: string; phone: string; np: SavedNovaPoshta | null };

export const EMPTY_CONTACTS: SavedContacts = { name: "", phone: "", np: null };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export function parseContacts(raw: string | null): SavedContacts {
  if (!raw) return EMPTY_CONTACTS;
  try {
    const data = JSON.parse(raw) as Record<string, unknown> | null;
    const np = savedNpSchema.safeParse(data?.np);
    // Пункт іншого виду, ніж збережений перемикач, — пункт не підставляємо
    const consistent = np.success && (!np.data.warehouse || np.data.warehouse.kind === np.data.kind);
    return {
      name: text(data?.name, 60),
      phone: text(data?.phone, 40),
      np: np.success ? (consistent ? np.data : { ...np.data, warehouse: null }) : null,
    };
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
