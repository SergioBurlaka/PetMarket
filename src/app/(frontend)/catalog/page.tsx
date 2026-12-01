import { connection } from "next/server";

import { CatalogView } from "@/components/catalog/CatalogView";
import { SubcategoryChips } from "@/components/catalog/Subnav";
import { categoryHref } from "@/lib/catalog/categoryTree";
import { getCatalogData, getCategoryTree } from "@/lib/queries/catalog";
import { getSite } from "@/lib/queries/site";

import { assertPageExists, catalogMetadata, readFilters, type SearchParamsProp } from "./shared";

export async function generateMetadata({ searchParams }: SearchParamsProp) {
  // Як і сторінка: метадані читають Payload — лише на запиті, не під час build
  await connection();
  return catalogMetadata({ name: "Товари для тварин", basePath: "/catalog", filters: await readFilters(searchParams) });
}

/** /catalog — усі опубліковані товари; сюди ведуть бренди й «Акції» з головної */
export default async function CatalogPage({ searchParams }: SearchParamsProp) {
  await connection();
  const filters = await readFilters(searchParams);
  const [data, tree, site] = await Promise.all([
    getCatalogData({ category: null, categoryIds: null, animal: null }, filters),
    getCategoryTree(),
    getSite(),
  ]);
  assertPageExists(filters, data);

  return (
    <CatalogView
      title="Каталог"
      breadcrumbs={[
        { name: "Головна", href: "/" },
        { name: "Каталог", href: "/catalog" },
      ]}
      basePath="/catalog"
      filters={filters}
      data={data}
      phone={site.phone}
      subnav={<SubcategoryChips items={data.subcategories.map((c) => ({ label: c.name, href: categoryHref(tree, c.id) }))} />}
    />
  );
}
