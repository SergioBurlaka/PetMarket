// Дані головної: Local API Payload → прості view-моделі для компонентів.
// Кожен блок кешується з тегом своєї колекції (src/lib/cache.ts) і скидається
// хуками Payload, коли менеджер змінює дані в адмінці.

import config from "@payload-config";
import { getPayload } from "payload";

import { type IconName, isIconName } from "@/components/Icon";
import { HOME_LIMITS, hitFilterLabels } from "@/config/home";
import { cached, TAGS } from "@/lib/cache";
import { type HitFilter, hitFilters, type Tone, toneAt } from "@/lib/homeView";
import { type ProductCardView, toProductCard } from "@/lib/productView";

import { HOME_CATEGORIES_WHERE, HOME_HITS_WHERE } from "./filters";
import { AS_VISITOR, getAnimals, getSite, getStores, type SiteView, type StoreView } from "./site";

export type NavTile = { id: string; label: string; href: string; icon: IconName; tone: Tone };

export type BrandView = {
  id: string;
  name: string;
  href: string;
  logo: { url: string; alt: string; width: number; height: number } | null;
};

/** Дані самої головної; шапка й підвал беруть свої з getSiteChrome() у layout */
export type HomeData = {
  promos: SiteView["promos"];
  instagram: SiteView["instagram"];
  animals: NavTile[];
  categories: NavTile[];
  hits: { products: ProductCardView[]; filters: HitFilter[] };
  stores: StoreView[];
  brands: BrandView[];
};

export const icon = (name: unknown, fallback: IconName): IconName => (isIconName(name) ? name : fallback);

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
    promos: site.promos,
    instagram: site.instagram,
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
    brands,
  };
}
