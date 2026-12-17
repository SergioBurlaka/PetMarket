// Дрібні правила відображення головної: телефон, Instagram, маршрут, фони карток.

import { normalizePhone } from "./phone";

/** Ротація фонів карток з дизайн-системи: pink → lavender → powder */
const TONES = ["pink", "lavender", "powder"] as const;
export type Tone = (typeof TONES)[number];

export const toneAt = (index: number): Tone => TONES[index % TONES.length];

/**
 * Посилання tel: з номера в будь-якому записі: «+38 (061) 123-45-67», «0611234567» → «tel:+380611234567».
 * Нерозпізнаний номер — null (тоді телефон не показуємо).
 */
export function telHref(phone: string | null | undefined): string | null {
  const normalized = normalizePhone(phone);
  return normalized ? `tel:${normalized}` : null;
}

/** «https://www.instagram.com/my_pets_shop_zp/» → «@my_pets_shop_zp»; не посилання на профіль — null */
export function instagramHandle(url: string | null | undefined): string | null {
  try {
    const { protocol, hostname, pathname } = new URL(url ?? "");
    const handle = pathname.split("/").find(Boolean);
    // Лише https і сам instagram.com чи його піддомен: «javascript:…» і «evilinstagram.com» не пройдуть
    const isInstagram = hostname === "instagram.com" || hostname.endsWith(".instagram.com");
    return protocol === "https:" && isInstagram && handle ? `@${handle}` : null;
  } catch {
    return null;
  }
}

/** Маршрут у Google Maps: точно за координатами, якщо вони є, інакше пошук за адресою */
export function storeRouteUrl(store: { address: string; lat?: number | null; lng?: number | null }): string {
  const query =
    typeof store.lat === "number" && typeof store.lng === "number"
      ? `${store.lat},${store.lng}`
      : `Запоріжжя, ${store.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export type SiteImage = { url: string; alt: string };

type MediaSize = { url?: string | null } | null | undefined;

/**
 * Фото з медіатеки (банер, магазин): перший наявний розмір із `sizes` за порядком.
 * Зв'язок не підставлений (число), фото нема чи жодного розміру — null: компонент покаже заглушку.
 */
export function siteImage(
  media: number | { alt?: string | null; sizes?: Record<string, MediaSize> | null } | null | undefined,
  sizes: string[],
): SiteImage | null {
  if (!media || typeof media !== "object") return null;
  for (const size of sizes) {
    const url = media.sizes?.[size]?.url;
    if (url) return { url, alt: media.alt ?? "" };
  }
  return null;
}

export type HitFilter = { id: string; label: string };

/**
 * Вкладки фільтра хітів: «Усі» + тварини (у порядку з CMS), для яких серед хітів є товари.
 * Вкладку без товарів не показуємо.
 */
export function hitFilters(
  animals: { slug: string; name: string }[],
  products: { animals: string[] }[],
  labels: Record<string, string>,
): HitFilter[] {
  const present = new Set(products.flatMap((p) => p.animals));
  return [
    { id: "all", label: "Усі" },
    ...animals.filter((a) => present.has(a.slug)).map((a) => ({ id: a.slug, label: labels[a.slug] ?? a.name })),
  ];
}

/**
 * Лише повні ряди сітки, без «сиріт» в останньому ряду: 7 при 4 в ряду → 4, 9 → 8.
 * Менше одного ряду — показуємо все, що є (краще неповний ряд, ніж порожній блок).
 */
export function trimToFullRows<T>(items: T[], perRow: number): T[] {
  if (items.length < perRow) return items;
  return items.slice(0, Math.floor(items.length / perRow) * perRow);
}

/**
 * Чи ховати картку на 3 колонках (md…xl), щоб останній ряд не був неповним: з n карток
 * лишаються перші floor(n / 3) * 3 (4 → 3, 8 → 6). Менше 3 — не ховаємо нічого.
 * Компонент додає за цією ознакою `md:max-xl:hidden` (на 2 і 4 колонках видно всі).
 */
export function hideOnThreeCols(index: number, count: number): boolean {
  if (count < 3) return false;
  return index >= Math.floor(count / 3) * 3;
}

/** Спільний графік, якщо всі магазини працюють однаково; інакше null (графік — у картці магазину) */
export function commonHours(stores: { hours?: string | null }[]): string | null {
  const first = stores[0]?.hours?.trim();
  return first && stores.every((s) => s.hours?.trim() === first) ? first : null;
}
