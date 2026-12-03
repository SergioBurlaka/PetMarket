import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { CatalogView } from "@/components/catalog/CatalogView";
import { SearchNoResults } from "@/components/catalog/SearchNoResults";
import { EMPTY_FILTERS, toSearchParams } from "@/lib/catalog/params";
import { queryTitle, skuRedirect } from "@/lib/catalog/search";
import { getCatalogData, getSkuIndex } from "@/lib/queries/catalog";
import { getQuickCategories } from "@/lib/queries/home";
import { getSite } from "@/lib/queries/site";
import { pageRobots } from "@/lib/seo/indexing";
import { pageOpenGraph } from "@/lib/seo/metadata";

import { assertPageExists, readFilters, type SearchParamsProp } from "../catalog/shared";

export async function generateMetadata({ searchParams }: SearchParamsProp): Promise<Metadata> {
  // Як і сторінка: метадані читають Payload — лише на запиті, не під час build
  await connection();
  const { q } = await readFilters(searchParams, { withQuery: true });
  // Результати пошуку не індексуються (нескінченно багато адрес), посилання з них — так; без canonical
  const title = `Пошук: ${queryTitle(q ?? "")} | My Pets Shop`;
  return { title, robots: pageRobots({ index: false, follow: true }), openGraph: pageOpenGraph({ title }) };
}

/**
 * /search?q=… — той самий каталог (фільтри, сортування, пагінація, лічильники) з умовою запиту.
 * Без запиту — у каталог; точний артикул товару чи фасування — одразу на товар.
 */
export default async function SearchPage({ searchParams }: SearchParamsProp) {
  await connection();
  const filters = await readFilters(searchParams, { withQuery: true });
  const { q } = filters;
  if (!q) redirect("/catalog");

  const target = skuRedirect(q, await getSkuIndex());
  if (target) redirect(target);

  const [data, site, categories] = await Promise.all([
    getCatalogData({ category: null, categoryIds: null, animal: null }, filters),
    getSite(),
    // Для «нічого не знайшли»; з кешу, тож дешевше, ніж окремий запит після підрахунку
    getQuickCategories(),
  ]);
  assertPageExists(filters, data);

  const shown = queryTitle(q);
  // «Скинути фільтри» прибирає фільтри й сортування, але не запит
  const resetHref = `/search?${toSearchParams({ ...EMPTY_FILTERS, q })}`;

  return (
    <CatalogView
      title={
        <>
          Пошук: <span className="text-navy">«{shown}»</span>
        </>
      }
      breadcrumbs={[
        { name: "Головна", href: "/" },
        { name: "Пошук", href: resetHref },
      ]}
      basePath="/search"
      resetHref={resetHref}
      filters={filters}
      data={data}
      phone={site.phone}
      emptyState={<SearchNoResults query={shown} phone={site.phone} categories={categories} />}
    />
  );
}
