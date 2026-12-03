// Спільний вигляд текстових сторінок: /delivery, /about, /returns, /privacy, /terms.
// Маршрути — тонкі обгортки (src/app/(frontend)/{slug}/page.tsx); дані — колекція pages і налаштування сайту.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { Stores } from "@/components/Sections";
import { StaffEditTarget } from "@/components/staff/StaffContext";
import { formatUpdatedAt, LEGAL_PAGES, type PageSlug, sellerRows } from "@/lib/pages";
import { getPage } from "@/lib/queries/pages";
import { getSite, getStores, type SiteView } from "@/lib/queries/site";
import { pageOpenGraph } from "@/lib/seo/metadata";
import { petStoreJsonLd } from "@/lib/seo/structuredData";
import { absoluteUrl } from "@/lib/siteUrl";
import { adminEditUrl } from "@/lib/staff";

import { RichTextContent } from "./RichTextContent";

/** Блок магазинів під текстом: заголовок свій для кожної сторінки; немає — блоку нема */
const STORES_TITLE: Partial<Record<PageSlug, string>> = {
  delivery: "Де забрати замовлення",
  about: "Наші магазини",
};

/** Метадані сторінки: «{title} | My Pets Shop», опис для пошуковиків, canonical /{slug} */
export async function textPageMetadata(slug: PageSlug): Promise<Metadata> {
  // Метадані читають Payload — лише на запиті, не під час build
  await connection();
  const page = await getPage(slug);
  if (!page) return {};
  const title = `${page.title} | My Pets Shop`;
  const description = page.seoDescription ?? page.intro ?? undefined;
  return {
    title,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: pageOpenGraph({ title, description, url: `/${slug}` }),
  };
}

function HelpAside({ site }: { site: SiteView }) {
  if (!site.phone && !site.instagram) return null;
  return (
    <aside aria-labelledby="help-title" className="mt-12 flex flex-col gap-4 rounded-3xl border border-line bg-mist p-6 sm:p-8">
      <div className="flex flex-col gap-1">
        <h2 id="help-title" className="text-[22px] font-bold text-navy">
          Залишились питання?
        </h2>
        <p className="text-[15px] text-ink-soft">Допоможемо з вибором і замовленням.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {site.phone && (
          <a href={site.phone.href} className="flex h-12 items-center gap-2 rounded-full bg-navy px-5 font-semibold text-white hover:bg-navy/90">
            <Icon name="phone" size={18} />
            {site.phone.label}
          </a>
        )}
        {site.instagram && (
          <a
            href={site.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center gap-2 rounded-full bg-lavender px-5 font-semibold text-navy hover:bg-lavender-line"
          >
            <Icon name="instagram" size={18} />
            {site.instagram.handle}
          </a>
        )}
      </div>
    </aside>
  );
}

function SellerBlock({ site }: { site: SiteView }) {
  const rows = sellerRows(site.seller, site.phone);
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="seller-title" className="mt-8 rounded-[20px] border border-line bg-mist p-6">
      <h2 id="seller-title" className="mb-3 text-[19px] font-bold text-navy">
        Продавець
      </h2>
      <dl className="grid gap-x-6 gap-y-2 text-[15px] sm:grid-cols-[max-content_1fr]">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-muted">{row.label}</dt>
            <dd className="mb-1 break-words text-ink sm:mb-0">
              {row.href ? (
                <a href={row.href} className="text-navy underline underline-offset-3 hover:text-coral-ink">
                  {row.value}
                </a>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export async function TextPage({ slug }: { slug: PageSlug }) {
  await connection();
  const page = await getPage(slug);
  if (!page) notFound();

  const storesTitle = STORES_TITLE[slug];
  const [site, stores] = await Promise.all([getSite(), storesTitle ? getStores() : []]);
  const isLegal = LEGAL_PAGES.includes(slug);
  const updated = isLegal ? formatUpdatedAt(page.updatedAt) : null;

  return (
    <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
      {/* «Про нас» — пошуковикам точки магазину (організація — на головній) */}
      {slug === "about" && stores.length > 0 && (
        <JsonLd data={stores.map((s) => petStoreJsonLd(s, site.phone?.e164 ?? null, absoluteUrl))} />
      )}
      <StaffEditTarget href={adminEditUrl("page", page.id)} label="сторінку" />
      <Breadcrumbs
        items={[
          { name: "Головна", href: "/" },
          { name: page.title, href: `/${slug}` },
        ]}
      />

      <article className="mx-auto max-w-[760px] pb-4 pt-6 sm:pt-10">
        <header className="mb-8 border-b border-line pb-7">
          <h1 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.5px] text-ink sm:text-[44px] sm:tracking-[-0.8px]">{page.title}</h1>
          {page.intro && <p className="mt-4 text-[17px] leading-[1.55] text-ink-soft sm:text-[19px]">{page.intro}</p>}
        </header>

        {page.content && <RichTextContent data={page.content} />}

        {updated && (
          <p className="mt-10 flex items-center gap-2 text-sm text-muted">
            <Icon name="clock" size={16} />
            Оновлено: <time dateTime={page.updatedAt}>{updated}</time>
          </p>
        )}
        {isLegal && <SellerBlock site={site} />}

        <HelpAside site={site} />
      </article>

      {storesTitle && <Stores stores={stores} title={storesTitle} />}
    </main>
  );
}
