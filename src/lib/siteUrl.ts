// Публічна адреса сайту — для canonical, metadataBase і JSON-LD. Лише серверна змінна SITE_URL
// (без NEXT_PUBLIC_): її читають у рантаймі, а не вшивають у збірку — образ, зібраний без неї,
// не почне посилатися на localhost.

const configured = process.env.SITE_URL?.trim();

if (!configured && process.env.NODE_ENV === "production") {
  console.warn("[siteUrl] SITE_URL не задано — canonical і JSON-LD вказуватимуть на http://localhost:3000");
}

export const SITE_URL = (configured || "http://localhost:3000").replace(/\/+$/, "");

export const absoluteUrl = (path: string): string => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
