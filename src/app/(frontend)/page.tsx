import type { Metadata } from "next";
import { connection } from "next/server";

import { BestSellers } from "@/components/BestSellers";
import { AnimalChips } from "@/components/AnimalChips";
import { CategorySidebar } from "@/components/CategorySidebar";
import { Hero, QuickCategories } from "@/components/Hero";
import { JsonLd } from "@/components/JsonLd";
import { Benefits, Brands, Instagram, Stores } from "@/components/Sections";
import { StaffEditTarget } from "@/components/staff/StaffContext";
import { getHomeData } from "@/lib/queries/home";
import { pageOpenGraph, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo/metadata";
import { organizationJsonLd, petStoreJsonLd } from "@/lib/seo/structuredData";
import { absoluteUrl } from "@/lib/siteUrl";
import { adminEditUrl } from "@/lib/staff";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: pageOpenGraph({ title: SITE_TITLE, description: SITE_DESCRIPTION, url: "/" }),
};

export default async function Home() {
  // Динамічний рендер: сторінка не пре-рендериться на build (тож build не ходить у БД),
  // а дані на запиті беруться з кешу (src/lib/cache.ts), який скидають хуки Payload
  await connection();
  const { promos, heroImage, instagram, phone, animals, categories, hits, stores, brands } = await getHomeData();
  const sitePhone = phone?.e164 ?? null;

  return (
    <main className="mx-auto max-w-[1360px] px-4 sm:px-6">
      {/* Пошуковикам: магазин як організація і його точки в Запоріжжі */}
      <JsonLd
        data={[
          organizationJsonLd({ phone: sitePhone, instagramUrl: instagram?.url ?? null }, absoluteUrl),
          ...stores.map((s) => petStoreJsonLd(s, sitePhone, absoluteUrl)),
        ]}
      />
      <StaffEditTarget href={adminEditUrl("home")} label="налаштування головної" />
      {/* Телефон (< 768px): чипи тварин → компактний банер → стрічка акцій → «Хіти» → плитки категорій;
          від md — бокове меню тварин поруч з банером, плитки під банером */}
      <div className="flex flex-col gap-4 md:gap-6 lg:flex-row lg:items-stretch">
        <AnimalChips animals={animals} />
        <CategorySidebar animals={animals} />
        <Hero promos={promos} heroImage={heroImage} categories={categories} />
      </div>
      {hits.products.length > 0 && <BestSellers products={hits.products} filters={hits.filters} />}
      <QuickCategories categories={categories} className="pt-4 md:hidden" />
      <Benefits />
      <Stores stores={stores} />
      <Brands brands={brands} />
      <Instagram instagram={instagram} />
    </main>
  );
}
