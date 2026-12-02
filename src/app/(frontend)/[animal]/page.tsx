import { notFound } from "next/navigation";
import { connection } from "next/server";

import { CatalogView } from "@/components/catalog/CatalogView";
import { CategoryTiles } from "@/components/catalog/Subnav";
import { StaffEditTarget } from "@/components/staff/StaffContext";
import { animalPageTitles } from "@/config/catalog";
import type { RawSearchParams } from "@/lib/catalog/params";
import { toneAt } from "@/lib/homeView";
import { iconOr } from "@/components/Icon";
import { getCatalogData } from "@/lib/queries/catalog";
import { getAnimals, getSite } from "@/lib/queries/site";
import { adminEditUrl } from "@/lib/staff";

import { assertPageExists, catalogMetadata, readFilters } from "../catalog/shared";

type Props = { params: Promise<{ animal: string }>; searchParams: Promise<RawSearchParams> };

const titleOf = (animal: { slug: string; name: string }) => animalPageTitles[animal.slug] ?? `Товари: ${animal.name}`;

export async function generateMetadata({ params, searchParams }: Props) {
  // Як і сторінка: метадані читають Payload — лише на запиті, не під час build
  await connection();
  const [{ animal: slug }, animals] = await Promise.all([params, getAnimals()]);
  const animal = animals.find((a) => a.slug === slug);
  if (!animal) return {};
  return catalogMetadata({ name: titleOf(animal), basePath: `/${animal.slug}`, filters: await readFilters(searchParams, { lockAnimal: true }) });
}

/**
 * /dog, /cat … — сторінка тварини. Маршрут верхнього рівня: статичні сторінки (/catalog, /admin,
 * іконки) мають пріоритет, а slug тварин не можуть бути зарезервованими словами (src/lib/reservedSlugs.ts).
 */
export default async function AnimalPage({ params, searchParams }: Props) {
  await connection();
  // Список тварин — з кешу: невідомий slug → 404 без запиту до БД
  const [{ animal: slug }, animals] = await Promise.all([params, getAnimals()]);
  const animal = animals.find((a) => a.slug === slug);
  if (!animal) notFound();

  const filters = await readFilters(searchParams, { lockAnimal: true });
  const [data, site] = await Promise.all([getCatalogData({ category: null, categoryIds: null, animal: animal.slug }, filters), getSite()]);
  assertPageExists(filters, data);

  const basePath = `/${animal.slug}`;
  const tiles = data.subcategories.map((c, i) => ({
    label: c.name,
    href: `/catalog/${c.slug}?animal=${animal.slug}`,
    icon: iconOr(c.icon, "box"),
    tone: toneAt(i),
  }));

  return (
    <>
      <StaffEditTarget href={adminEditUrl("animal", animal.id)} label="тварину" />
      <CatalogView
        title={titleOf(animal)}
        breadcrumbs={[
          { name: "Головна", href: "/" },
          { name: animal.name, href: basePath },
        ]}
        basePath={basePath}
        filters={filters}
        data={data}
        phone={site.phone}
        subnav={<CategoryTiles items={tiles} />}
      />
    </>
  );
}
