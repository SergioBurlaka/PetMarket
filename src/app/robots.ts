import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { siteIndexing } from "@/lib/seo/indexing";
import { absoluteUrl } from "@/lib/siteUrl";

/**
 * Індексація вимкнена (тест, локальна копія) — закрито все. Увімкнена — увесь магазин, крім адмінки
 * й службового проксі Нової Пошти, плюс адреса sitemap.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  // Рендер на запиті: SITE_INDEXING і SITE_URL читаються в рантаймі, а не «запікаються» під час build
  await connection();
  if (!siteIndexing()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/np/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
