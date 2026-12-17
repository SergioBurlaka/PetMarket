// Спільні дані сайту: налаштування (шапка), магазини (підвал), тварини (меню, каталог).
// Кешуються з тегами своїх колекцій (src/lib/cache.ts), скидаються хуками Payload.

import config from "@payload-config";
import { getPayload } from "payload";

import { cached, TAGS } from "@/lib/cache";
import { commonHours, instagramHandle, type SiteImage, siteImage, storeRouteUrl, telHref } from "@/lib/homeView";
import type { Seller } from "@/lib/pages";
import { formatPhone, normalizePhone } from "@/lib/phone";

export type SiteView = {
  topBarText: string | null;
  /** label — «+380 96 179 33 26», href — tel:, e164 — «+380961793326» (JSON-LD) */
  phone: { label: string; href: string; e164: string } | null;
  instagram: { url: string; handle: string } | null;
  promos: { label: string; badge: string | null; accent: "navy" | "coral" }[];
  /** Фото правої половини банера головної; null — пудровий фон з лапками */
  heroImage: SiteImage | null;
  /** Реквізити продавця: оферта, політика конфіденційності, підвал */
  seller: Seller;
};

export type StoreView = {
  id: string;
  address: string;
  note: string | null;
  hours: string | null;
  routeUrl: string;
  /** Телефон магазину «+380…»; не задано чи не розпізнано — null (JSON-LD бере загальний) */
  phone: string | null;
  /** Координати для JSON-LD; задано не обидві — null */
  geo: { lat: number; lng: number } | null;
  /** Фото магазину; null — картка з іконкою-міткою замість фото */
  photo: SiteImage | null;
};


export type AnimalView = { id: string; slug: string; name: string; icon: string | null | undefined };

/** Дані шапки й підвалу — однакові на всіх сторінках сайту */
export type SiteChrome = {
  site: SiteView;
  stores: StoreView[];
  /** Графік для підвалу, якщо в усіх магазинів однаковий */
  storesHours: string | null;
};

// Сайт читає дані як анонімний відвідувач: overrideAccess: false застосовує доступи колекцій
// (для товарів — лише published). Фільтр статусу в where все одно явний — подвійний захист.
export const AS_VISITOR = { overrideAccess: false } as const;

export const getSite = cached(
  async (): Promise<SiteView> => {
    const payload = await getPayload({ config });
    // depth 1 — лише заради фото банера (heroImage); filename потрібен Payload, щоб зібрати url розміру
    const settings = await payload.findGlobal({
      slug: "siteSettings",
      depth: 1,
      populate: { media: { alt: true, sizes: { full: { url: true, filename: true }, card: { url: true, filename: true } } } },
      ...AS_VISITOR,
    });
    // Показуємо «+380 96 179 33 26» незалежно від того, як номер записали в адмінці; tel: — без пробілів
    const phoneHref = telHref(settings.phone);
    const phoneLabel = formatPhone(settings.phone);
    const phoneE164 = normalizePhone(settings.phone);
    const handle = instagramHandle(settings.instagramUrl);
    return {
      topBarText: settings.topBarText?.trim() || null,
      phone: phoneHref && phoneLabel && phoneE164 ? { label: phoneLabel, href: phoneHref, e164: phoneE164 } : null,
      instagram: handle && settings.instagramUrl ? { url: settings.instagramUrl, handle } : null,
      promos: (settings.weeklyPromos ?? []).map((p) => ({
        label: p.label,
        badge: p.badge?.trim() || null,
        accent: p.accent === "coral" ? "coral" : "navy",
      })),
      heroImage: siteImage(settings.heroImage, ["full", "card"]),
      seller: {
        name: settings.sellerName,
        taxId: settings.sellerTaxId,
        address: settings.sellerAddress,
        email: settings.sellerEmail,
      },
    };
  },
  [TAGS.siteSettings],
  "site:settings",
);

export const getStores = cached(
  async (): Promise<StoreView[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "stores",
      sort: "order",
      pagination: false,
      // depth 1 — лише заради фото магазину
      depth: 1,
      select: { address: true, note: true, hours: true, phone: true, lat: true, lng: true, photo: true },
      populate: { media: { alt: true, sizes: { card: { url: true, filename: true } } } },
      ...AS_VISITOR,
    });
    return docs.map((s) => ({
      id: String(s.id),
      address: s.address,
      note: s.note?.trim() || null,
      hours: s.hours?.trim() || null,
      routeUrl: storeRouteUrl(s),
      phone: normalizePhone(s.phone),
      geo: typeof s.lat === "number" && typeof s.lng === "number" ? { lat: s.lat, lng: s.lng } : null,
      photo: siteImage(s.photo, ["card"]),
    }));
  },
  // Фото — з медіатеки: її хук скидає й тег stores (src/collections/Media.ts)
  [TAGS.stores],
  "site:stores",
);

/** Усі тварини за порядком — для меню, сторінок /[animal] і фільтра каталогу */
export const getAnimals = cached(
  async (): Promise<AnimalView[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "animals",
      sort: "order",
      pagination: false,
      depth: 0,
      select: { name: true, slug: true, icon: true },
      ...AS_VISITOR,
    });
    return docs.map((a) => ({ id: String(a.id), slug: a.slug ?? "", name: a.name, icon: a.icon }));
  },
  [TAGS.animals],
  "site:animals",
);

export async function getSiteChrome(): Promise<SiteChrome> {
  const [site, stores] = await Promise.all([getSite(), getStores()]);
  return { site, stores, storesHours: commonHours(stores) };
}
