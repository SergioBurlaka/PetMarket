import { notFound } from "next/navigation";
import { connection } from "next/server";

import { CatalogView } from "@/components/catalog/CatalogView";
import { SubcategoryChips } from "@/components/catalog/Subnav";
import { StaffEditTarget } from "@/components/staff/StaffContext";
import { ancestry, categoryHref, descendantIds, findByPath } from "@/lib/catalog/categoryTree";
import type { RawSearchParams } from "@/lib/catalog/params";
import { getCatalogData, getCategoryTree } from "@/lib/queries/catalog";
import { getSite } from "@/lib/queries/site";
import { adminEditUrl } from "@/lib/staff";

import { assertPageExists, catalogMetadata, readFilters } from "../shared";

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<RawSearchParams> };

export async function generateMetadata({ params, searchParams }: Props) {
  // Як і сторінка: метадані читають Payload — лише на запиті, не під час build
  await connection();
  const [{ slug }, tree] = await Promise.all([params, getCategoryTree()]);
  const category = findByPath(tree, slug);
  // Невідомий шлях — сторінка сама віддасть 404
  if (!category) return {};
  return catalogMetadata({ name: category.name, basePath: categoryHref(tree, category.id), filters: await readFilters(searchParams) });
}

/** /catalog/litter/silica — категорія за повним шляхом slug, з товарами всіх підкатегорій */
export default async function CategoryPage({ params, searchParams }: Props) {
  await connection();
  const [{ slug }, tree] = await Promise.all([params, getCategoryTree()]);
  const category = findByPath(tree, slug);
  if (!category) notFound();

  const filters = await readFilters(searchParams);
  const [data, site] = await Promise.all([
    getCatalogData({ category, categoryIds: descendantIds(tree, category.id), animal: null }, filters),
    getSite(),
  ]);
  assertPageExists(filters, data);

  const basePath = categoryHref(tree, category.id);
  const chips =
    data.subcategories.length > 0
      ? [
          { label: "Усі", href: basePath, active: true },
          ...data.subcategories.map((c) => ({ label: c.name, href: categoryHref(tree, c.id) })),
        ]
      : [];

  return (
    <>
      <StaffEditTarget href={adminEditUrl("category", category.id)} label="категорію" />
      <CatalogView
        title={category.name}
        breadcrumbs={[
          { name: "Головна", href: "/" },
          ...ancestry(tree, category.id).map((c) => ({ name: c.name, href: categoryHref(tree, c.id) })),
        ]}
        basePath={basePath}
        filters={filters}
        data={data}
        phone={site.phone}
        subnav={<SubcategoryChips items={chips} />}
      />
    </>
  );
}
