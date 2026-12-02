import { connection } from "next/server";

import { BestSellers } from "@/components/BestSellers";
import { CategorySidebar } from "@/components/CategorySidebar";
import { Hero } from "@/components/Hero";
import { Benefits, Brands, Instagram, Stores } from "@/components/Sections";
import { StaffEditTarget } from "@/components/staff/StaffContext";
import { getHomeData } from "@/lib/queries/home";
import { adminEditUrl } from "@/lib/staff";

export default async function Home() {
  // Динамічний рендер: сторінка не пре-рендериться на build (тож build не ходить у БД),
  // а дані на запиті беруться з кешу (src/lib/cache.ts), який скидають хуки Payload
  await connection();
  const { promos, instagram, animals, categories, hits, stores, brands } = await getHomeData();

  return (
    <main className="mx-auto max-w-[1360px] px-4 sm:px-6">
      <StaffEditTarget href={adminEditUrl("home")} label="налаштування головної" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
        <CategorySidebar animals={animals} />
        <Hero promos={promos} categories={categories} />
      </div>
      {hits.products.length > 0 && <BestSellers products={hits.products} filters={hits.filters} />}
      <Benefits />
      <Stores stores={stores} />
      <Brands brands={brands} />
      <Instagram instagram={instagram} />
    </main>
  );
}
