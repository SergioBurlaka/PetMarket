import type { Metadata } from "next";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { issueCheckoutFormToken } from "@/lib/orders/formToken";
import { getSite, getStores } from "@/lib/queries/site";

export const metadata: Metadata = {
  title: "Оформлення замовлення | My Pets Shop",
  robots: { index: false, follow: false },
};

/** /checkout — оформлення без реєстрації; товари — з кошика в браузері, магазини — з CMS */
export default async function CheckoutPage() {
  // Токен форми — час саме цього запиту; магазини читаються з Payload, тож не на build
  await connection();
  const [stores, site] = await Promise.all([getStores(), getSite()]);
  const formToken = issueCheckoutFormToken();

  return (
    <>
      <CheckoutHeader back={{ href: "/cart", label: "Кошик" }} phone={site.phone} />
      <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
        {/* На телефоні крихти заміняє «← Кошик» у CheckoutHeader */}
        <div className="max-md:hidden">
          <Breadcrumbs
            items={[
              { name: "Головна", href: "/" },
              { name: "Кошик", href: "/cart" },
              { name: "Оформлення", href: "/checkout" },
            ]}
          />
        </div>
        <CheckoutView stores={stores.map(({ id, address, note, hours }) => ({ id, address, note, hours }))} formToken={formToken} />
      </main>
    </>
  );
}
