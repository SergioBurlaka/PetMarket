import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { connection } from "next/server";

import { CartToast } from "@/components/CartToast";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Sections";
import { StaffBar } from "@/components/staff/StaffBar";
import { StaffProvider } from "@/components/staff/StaffContext";
import { getSiteChrome } from "@/lib/queries/site";
import { CLOSED_ROBOTS, siteIndexing } from "@/lib/seo/indexing";
import { pageOpenGraph, SITE_DESCRIPTION, SITE_TITLE, SITE_TWITTER } from "@/lib/seo/metadata";
import { SITE_URL } from "@/lib/siteUrl";

import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
});

// Функція, а не об'єкт: SITE_INDEXING і GOOGLE_SITE_VERIFICATION читаються на запиті, а не під час build
export function generateMetadata(): Metadata {
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  return {
    // Відносні canonical і посилання в метаданих стають абсолютними від адреси сайту
    metadataBase: new URL(SITE_URL),
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // Сторінки без свого openGraph (кошик, пошук) — картка сайту із загальною картинкою
    openGraph: pageOpenGraph({ title: SITE_TITLE, description: SITE_DESCRIPTION }),
    twitter: SITE_TWITTER,
    // Індексація вимкнена — усі сторінки закриті; сторінки зі своїм robots закриваються через pageRobots
    ...(siteIndexing() ? {} : { robots: CLOSED_ROBOTS }),
    ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Шапка й підвал однакові на всіх сторінках і читають Payload (телефон, магазини) —
  // тож рендер динамічний: build не ходить у БД, дані беруться з кешу
  await connection();
  const { site, stores, storesHours } = await getSiteChrome();

  return (
    // Змінна шрифту — на <html>: --font-sans з @theme живе на :root і має бачити --font-onest
    <html lang="uk" className={onest.variable}>
      {/* Липка панель «У кошик» сторінки товару (data-sticky-buy) на мобільному — відступ, щоб не закривала підвал */}
      <body className="antialiased max-lg:has-[[data-sticky-buy]]:pb-20">
        {/* Смужку персоналу й ціль «Редагувати» браузер визначає сам — сервер сесію не читає */}
        <StaffProvider>
          <StaffBar />
          <Header topBarText={site.topBarText} phone={site.phone} />
          {children}
          <Footer phone={site.phone} seller={site.seller} stores={stores} storesHours={storesHours} />
          <CartToast />
        </StaffProvider>
      </body>
    </html>
  );
}
