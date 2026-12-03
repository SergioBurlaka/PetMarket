import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { getCategoryTree } from "@/lib/queries/catalog";
import { getAnimals } from "@/lib/queries/site";
import { getSitemapData } from "@/lib/queries/sitemap";
import { buildSitemap } from "@/lib/seo/sitemap";
import { absoluteUrl } from "@/lib/siteUrl";

/** /sitemap.xml — з даних Payload, на запиті (build у БД не ходить), з кешу; скидається хуками колекцій */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [{ products, pages }, tree, animals] = await Promise.all([getSitemapData(), getCategoryTree(), getAnimals()]);
  return buildSitemap({ products, pages, tree, animals }, absoluteUrl);
}
