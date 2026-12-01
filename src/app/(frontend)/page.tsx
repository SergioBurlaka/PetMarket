import { connection } from "next/server";

import { BestSellers } from "@/components/BestSellers";
import { CategorySidebar } from "@/components/CategorySidebar";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Benefits, Brands, Footer, Instagram, Stores } from "@/components/Sections";
import { getHomeData } from "@/lib/queries/home";

export default async function Home() {
  // Динамічний рендер: сторінка не пре-рендериться на build (тож build не ходить у БД),
  // а дані на запиті беруться з кешу (src/lib/cache.ts), який скидають хуки Payload
  await connection();
  const { site, animals, categories, hits, stores, storesHours, brands } = await getHomeData();

  return (
    <>
      <Header topBarText={site.topBarText} phone={site.phone} />
      <main className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
          <CategorySidebar animals={animals} />
          <Hero promos={site.promos} categories={categories} />
        </div>
        {hits.products.length > 0 && <BestSellers products={hits.products} filters={hits.filters} />}
        <Benefits />
        <Stores stores={stores} />
        <Brands brands={brands} />
        <Instagram instagram={site.instagram} />
      </main>
      <Footer phone={site.phone} stores={stores} storesHours={storesHours} />
    </>
  );
}
