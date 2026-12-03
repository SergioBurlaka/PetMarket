import type { Metadata } from "next";

import { CartView } from "@/components/cart/CartView";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { pageRobots } from "@/lib/seo/indexing";
import { pageOpenGraph } from "@/lib/seo/metadata";

// Функція, а не об'єкт: SITE_INDEXING читається на запиті
export function generateMetadata(): Metadata {
  const title = "Кошик | My Pets Shop";
  return { title, robots: pageRobots({ index: false, follow: true }), openGraph: pageOpenGraph({ title, url: "/cart" }) };
}

/** /cart — кошик живе в браузері (localStorage), ціни й наявність підтягує клієнт із сервера */
export default function CartPage() {
  return (
    <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Головна", href: "/" },
          { name: "Кошик", href: "/cart" },
        ]}
      />
      <CartView />
    </main>
  );
}
