import { BestSellers } from "@/components/BestSellers";
import { CategorySidebar } from "@/components/CategorySidebar";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Benefits, Brands, Footer, Instagram, Stores } from "@/components/Sections";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
          <CategorySidebar />
          <Hero />
        </div>
        <BestSellers />
        <Benefits />
        <Stores />
        <Brands />
        <Instagram />
      </main>
      <Footer />
    </>
  );
}
