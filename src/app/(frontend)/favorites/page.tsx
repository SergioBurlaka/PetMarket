import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { FavoritesView } from "@/components/favorites/FavoritesView";
import { pageRobots } from "@/lib/seo/indexing";
import { pageOpenGraph } from "@/lib/seo/metadata";

// Функція, а не об'єкт: SITE_INDEXING читається на запиті
export function generateMetadata(): Metadata {
  const title = "Обране | My Pets Shop";
  return { title, robots: pageRobots({ index: false, follow: true }), openGraph: pageOpenGraph({ title, url: "/favorites" }) };
}

/** /favorites — обране живе в браузері (localStorage), картки товарів підтягує клієнт із сервера */
export default function FavoritesPage() {
  return (
    <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Головна", href: "/" },
          { name: "Обране", href: "/favorites" },
        ]}
      />
      <FavoritesView />
    </main>
  );
}
