// Персонал на сайті: хто залогінений (за відповіддю /api/users/me) і куди вести в адмінку.
// Чиста логіка без React — використовують StaffBar у браузері й тести.

import { z } from "zod";

export type StaffRole = "admin" | "manager";

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Адміністратор",
  manager: "Менеджер",
};

export type Staff = { name: string; role: StaffRole; roleLabel: string };

const meSchema = z.object({
  user: z
    .object({
      email: z.string(),
      name: z.string().nullish(),
      role: z.string().nullish(),
    })
    .nullable(),
});

/**
 * Відповідь GET /api/users/me → персонал або null. Немає користувача, невідома роль,
 * неочікуваний формат — null: смужку персоналу тоді не показуємо (покупці не мають акаунтів).
 */
export function staffFrom(response: unknown): Staff | null {
  const parsed = meSchema.safeParse(response);
  const user = parsed.success ? parsed.data.user : null;
  if (!user) return null;
  const role = user.role;
  if (role !== "admin" && role !== "manager") return null;
  return { name: user.name?.trim() || user.email, role, roleLabel: STAFF_ROLE_LABELS[role] };
}

export type AdminEditKind = "product" | "category" | "animal" | "page" | "home";

const COLLECTION_OF: Record<Exclude<AdminEditKind, "home">, string> = {
  product: "products",
  category: "categories",
  animal: "animals",
  page: "pages",
};

/** Документ в адмінці для сторінки сайту; головна — глобальні налаштування сайту */
export function adminEditUrl(kind: AdminEditKind, id?: number | string): string {
  if (kind === "home") return "/admin/globals/siteSettings";
  return `/admin/collections/${COLLECTION_OF[kind]}/${encodeURIComponent(String(id))}`;
}

/** Список замовлень в адмінці, відфільтрований за статусом «Нове» */
export const NEW_ORDERS_ADMIN_URL = `/admin/collections/orders?${new URLSearchParams({ "where[status][equals]": "new" })}`;

/**
 * Кількість нових замовлень — ендпоінт count Payload ({ totalDocs }) без самих документів
 * (limit=0 у списку Payload 3 означає «без ліміту», а не «нуль документів»)
 */
export const NEW_ORDERS_COUNT_URL = `/api/orders/count?${new URLSearchParams({ "where[status][equals]": "new" })}`;

/** totalDocs з відповіді count Payload; немає — null */
export function totalDocsOf(response: unknown): number | null {
  const n = (response as { totalDocs?: unknown } | null)?.totalDocs;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : null;
}
