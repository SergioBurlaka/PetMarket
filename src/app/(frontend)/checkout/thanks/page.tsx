import type { Metadata } from "next";
import { connection } from "next/server";

import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { ThanksView } from "@/components/checkout/ThanksView";
import { getSite } from "@/lib/queries/site";

export const metadata: Metadata = {
  title: "Дякуємо за замовлення | My Pets Shop",
  robots: { index: false, follow: false },
};

/** /checkout/thanks — сервер замовлення не читає: деталі показує клієнт із sessionStorage */
export default async function ThanksPage() {
  await connection();
  const site = await getSite();
  return (
    <>
      <CheckoutHeader back={{ href: "/", label: "На головну" }} phone={site.phone} />
      <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
        <ThanksView phone={site.phone} />
      </main>
    </>
  );
}
