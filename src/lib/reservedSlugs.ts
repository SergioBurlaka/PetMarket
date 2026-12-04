// Сторінки тварин живуть на верхньому рівні URL (/dog, /cat). Ці slug зайняті або
// зарезервовані під сторінки сайту й службові файли — тварина з таким slug перекрила б їх.

export const RESERVED_TOP_LEVEL_SLUGS = [
  "catalog",
  "product",
  "cart",
  "checkout",
  "order",
  "search",
  "admin",
  "api",
  "stores",
  "delivery",
  "about",
  "favorites",
  "returns",
  "privacy",
  "terms",
  "sitemap",
  "robots",
  "favicon",
  "icon",
  "manifest",
  "opengraph-image",
  "np",
  "healthz",
] as const;

const reserved: ReadonlySet<string> = new Set(RESERVED_TOP_LEVEL_SLUGS);

export const isReservedSlug = (slug: string): boolean => reserved.has(slug.trim().toLowerCase());
