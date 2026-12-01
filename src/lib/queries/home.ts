// Дані головної: Local API Payload → прості view-моделі для компонентів.
// Кожен блок кешується з тегом своєї колекції (src/lib/cache.ts) і скидається
// хуками Payload, коли менеджер змінює дані в адмінці.

import config from "@payload-config";
import { getPayload } from "payload";

import { type IconName, isIconName } from "@/components/Icon";
import { HOME_LIMITS, hitFilterLabels } from "@/config/home";
import { cached, TAGS } from "@/lib/cache";
import {
  commonHours,
  type HitFilter,
  hitFilters,
  instagramHandle,
  storeRouteUrl,
  telHref,
  type Tone,
  toneAt,
} from "@/lib/homeView";
import { type ProductCardView, toProductCard } from "@/lib/productView";

import { HOME_CATEGORIES_WHERE, HOME_HITS_WHERE } from "./filters";

export type NavTile = { id: string; label: string; href: string; icon: IconName; tone: Tone };

export type SiteView = {
  topBarText: string | null;
  phone: { label: string; href: string } | null;
  instagram: { url: string; handle: string } | null;
  promos: { label: string; badge: string | null; accent: "navy" | "coral" }[];
};

export type StoreView = { id: string; address: string; note: string | null; hours: string | null; routeUrl: string };

export type BrandView = {
  id: string;
  name: string;
  href: string;
  logo: { url: string; alt: string; width: number; height: number } | null;
};

export type HomeData = {
  site: SiteView;
  animals: NavTile[];
  categories: NavTile[];
  hits: { products: ProductCardView[]; filters: HitFilter[] };
  stores: StoreView[];
  /** Графік для підвалу, якщо в усіх магазинів однаковий */
  storesHours: string | null;
  brands: BrandView[];
};

// Сайт читає дані як анонімний відвідувач: overrideAccess: false застосовує доступи колекцій
// (для товарів — лише published). Фільтр статусу в where все одно явний — подвійний захист.
const AS_VISITOR = { overrideAccess: false } as const;

const icon = (name: unknown, fallback: IconName): IconName => (isIconName(name) ? name : fallback);

const getSite = cached(
  async (): Promise<SiteView> => {
    const payload = await getPayload({ config });
    const settings = await payload.findGlobal({ slug: "siteSettings", depth: 0, ...AS_VISITOR });
    const phoneHref = telHref(settings.phone);
    const handle = instagramHandle(settings.instagramUrl);
    return {
      topBarText: settings.topBarText?.trim() || null,
      phone: phoneHref && settings.phone ? { label: settings.phone.trim(), href: phoneHref } : null,
      instagram: handle && settings.instagramUrl ? { url: settings.instagramUrl, handle } : null,
      promos: (settings.weeklyPromos ?? []).map((p) => ({
        label: p.label,
        badge: p.badge?.trim() || null,
        accent: p.accent === "coral" ? "coral" : "navy",
      })),
    };
  },
  [TAGS.siteSettings],
  "home:site",
);

const getAnimals = cached(
  async () => {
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
  "home:animals",
);

const getCategories = cached(
  async (): Promise<NavTile[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "categories",
      where: HOME_CATEGORIES_WHERE,
      sort: "order",
      limit: HOME_LIMITS.categories,
      depth: 0,
      select: { name: true, shortName: true, slug: true, icon: true },
      ...AS_VISITOR,
    });
    return docs.map((c, i) => ({
      id: String(c.id),
      label: c.shortName?.trim() || c.name,
      href: `/catalog/${c.slug}`,
      icon: icon(c.icon, "box"),
      tone: toneAt(i),
    }));
  },
  [TAGS.categories],
  "home:categories",
);

const getHits = cached(
  async (): Promise<ProductCardView[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "products",
      where: HOME_HITS_WHERE,
      sort: "-updatedAt",
      limit: HOME_LIMITS.hits,
      depth: 1,
      // Лише поля картки — без опису, складу й SEO
      select: {
        title: true,
        slug: true,
        unit: true,
        priceKopiyky: true,
        oldPriceKopiyky: true,
        stockQuantity: true,
        minGrams: true,
        variants: true,
        badges: true,
        promoLabel: true,
        brand: true,
        images: true,
        animals: true,
      },
      // filename потрібен Payload, щоб зібрати url розміру фото
      populate: {
        brands: { name: true },
        animals: { slug: true },
        media: { alt: true, sizes: { card: { url: true, width: true, height: true, filename: true } } },
      },
      ...AS_VISITOR,
    });
    return docs.map(toProductCard);
  },
  // Бренди й тварини теж у тегах: картка показує назву бренду, фільтр — тварин
  [TAGS.products, TAGS.brands, TAGS.animals],
  "home:hits",
);

const getStores = cached(
  async (): Promise<StoreView[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "stores",
      sort: "order",
      pagination: false,
      depth: 0,
      select: { address: true, note: true, hours: true, lat: true, lng: true },
      ...AS_VISITOR,
    });
    return docs.map((s) => ({
      id: String(s.id),
      address: s.address,
      note: s.note?.trim() || null,
      hours: s.hours?.trim() || null,
      routeUrl: storeRouteUrl(s),
    }));
  },
  [TAGS.stores],
  "home:stores",
);

const getBrands = cached(
  async (): Promise<BrandView[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "brands",
      sort: "name",
      limit: HOME_LIMITS.brands,
      depth: 1,
      select: { name: true, slug: true, logo: true },
      populate: { media: { alt: true, sizes: { thumbnail: { url: true, width: true, height: true, filename: true } } } },
      ...AS_VISITOR,
    });
    return docs.map((b) => {
      const logo = typeof b.logo === "object" && b.logo ? b.logo.sizes?.thumbnail : null;
      return {
        id: String(b.id),
        name: b.name,
        href: `/catalog?brand=${b.slug}`,
        logo:
          logo?.url && logo.width && logo.height
            ? { url: logo.url, alt: b.name, width: logo.width, height: logo.height }
            : null,
      };
    });
  },
  [TAGS.brands],
  "home:brands",
);

/** Усі дані головної паралельними запитами */
export async function getHomeData(): Promise<HomeData> {
  const [site, animals, categories, hits, stores, brands] = await Promise.all([
    getSite(),
    getAnimals(),
    getCategories(),
    getHits(),
    getStores(),
    getBrands(),
  ]);

  return {
    site,
    animals: animals.map((a, i) => ({
      id: a.id,
      label: a.name,
      href: `/${a.slug}`,
      icon: icon(a.icon, "star"),
      tone: toneAt(i),
    })),
    categories,
    hits: { products: hits, filters: hitFilters(animals, hits, hitFilterLabels) },
    stores,
    storesHours: commonHours(stores),
    brands,
  };
}
