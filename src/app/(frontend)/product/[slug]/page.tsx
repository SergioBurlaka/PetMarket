import { RichText } from "@payloadcms/richtext-lexical/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Breadcrumbs, type Crumb } from "@/components/catalog/Breadcrumbs";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";
import { BuyBox } from "@/components/product/BuyBox";
import { ProductGallery } from "@/components/product/ProductGallery";
import { type ProductTab, ProductTabs } from "@/components/product/ProductTabs";
import { StaffEditTarget } from "@/components/staff/StaffContext";
import { deliveryTab, helpAside } from "@/config/product";
import { ancestry, categoryHref } from "@/lib/catalog/categoryTree";
import type { RawSearchParams } from "@/lib/catalog/params";
import { placeholderIcon } from "@/lib/catalog/placeholderIcon";
import { hideOnThreeCols, toneAt } from "@/lib/homeView";
import { productJsonLd, type ProductPageView, productSeo, selectPack } from "@/lib/productPage";
import { getCategoryTree } from "@/lib/queries/catalog";
import { getProductBySlug, getSimilarProducts } from "@/lib/queries/product";
import { getSite } from "@/lib/queries/site";
import { pageOpenGraph } from "@/lib/seo/metadata";
import { absoluteUrl } from "@/lib/siteUrl";
import { adminEditUrl } from "@/lib/staff";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<RawSearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Метадані читають Payload — лише на запиті, не під час build
  await connection();
  const product = await getProductBySlug((await params).slug);
  // Невідомий товар — сторінка сама віддасть 404
  if (!product) return {};
  const seo = productSeo(product);
  const image = product.images[0]?.full;
  return {
    title: seo.title,
    description: seo.description,
    // canonical без ?pack: усі фасування — одна сторінка
    alternates: { canonical: product.href },
    // Є фото — картка з фото товару; нема — загальна картинка сайту
    openGraph: pageOpenGraph({
      title: seo.title,
      description: seo.description,
      url: product.href,
      image: image ? { url: image.url, width: image.width, height: image.height, alt: product.title } : null,
    }),
  };
}

/** Вкладки без порожніх: немає опису чи складу — вкладка не показується */
function productTabs(product: ProductPageView): ProductTab[] {
  const tabs: ProductTab[] = [];
  if (product.description) {
    tabs.push({
      id: "description",
      label: "Опис",
      content: <RichText data={product.description} className="flex flex-col gap-3" />,
    });
  }
  if (product.composition) {
    tabs.push({ id: "composition", label: "Склад", content: <p className="whitespace-pre-line">{product.composition}</p> });
  }
  tabs.push({
    id: "delivery",
    label: "Доставка і оплата",
    content: (
      <div className="flex flex-col gap-3">
        {deliveryTab.map((d) => (
          <p key={d.title}>
            <strong className="text-ink">{d.title}.</strong> {d.text}
          </p>
        ))}
        <Link
          href="/delivery"
          className="mt-1 inline-flex items-center gap-1.5 self-start text-[15px] font-semibold text-navy underline underline-offset-3 hover:text-coral-ink"
        >
          Детальніше про доставку й оплату
          <Icon name="arrow" size={16} />
        </Link>
      </div>
    ),
  });
  return tabs;
}

/** /product/{slug} — сторінка товару; ?pack={sku} відкриває потрібне фасування */
export default async function ProductPage({ params, searchParams }: Props) {
  await connection();
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();

  const [tree, site, query, similar] = await Promise.all([
    getCategoryTree(),
    getSite(),
    searchParams,
    product.categoryId === null ? [] : getSimilarProducts(product.id, product.categoryId, product.animalIds),
  ]);

  // Крихти й JSON-LD BreadcrumbList будуються з одного списку — URL у розмітці й на сторінці збігаються
  const crumbs: Crumb[] = [
    { name: "Головна", href: "/" },
    ...(product.categoryId === null ? [] : ancestry(tree, product.categoryId)).map((c) => ({ name: c.name, href: categoryHref(tree, c.id) })),
    { name: product.title, href: product.href },
  ];

  const requestedPack = typeof query.pack === "string" ? query.pack : null;
  const initialPackSku = product.sale.kind === "packs" ? selectPack(product.sale.packs, requestedPack).sku : null;
  const jsonLd = productJsonLd(product, absoluteUrl);

  return (
    // pb-16 — відступ перед підвалом, як у каталозі
    <main className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
      <JsonLd data={jsonLd} />
      <StaffEditTarget href={adminEditUrl("product", product.id)} label="товар" />
      <Breadcrumbs items={crumbs} />

      <div className="grid items-start gap-8 pt-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
        <ProductGallery
          images={product.images}
          title={product.title}
          badge={product.badge}
          toneIndex={Number(product.id)}
          placeholderIcon={placeholderIcon(tree, product.categoryId)}
        />
        {/* У клієнтський компонент — лише потрібні поля: опис (Lexical) уже відрендерений на сервері */}
        <BuyBox
          product={{ id: product.id, slug: product.slug, title: product.title, sku: product.sku, brand: product.brand, sale: product.sale }}
          image={product.images[0]?.thumb.url ?? null} initialPackSku={initialPackSku} />
      </div>

      <section aria-label="Про товар" className="flex flex-wrap items-start gap-10 pt-14">
        <div className="min-w-0 flex-[2_1_560px]">
          <ProductTabs tabs={productTabs(product)} />
        </div>
        {site.phone && (
          <aside className="flex flex-[1_1_300px] flex-col gap-2.5 rounded-3xl bg-lavender p-6">
            <strong className="text-[17px] text-navy">{helpAside.title}</strong>
            <span className="text-[15px] leading-normal text-ink-soft">{helpAside.text}</span>
            <a
              href={site.phone.href}
              className="mt-1 flex h-11 items-center gap-2 self-start rounded-full bg-navy px-4.5 font-semibold text-white hover:bg-navy/90"
            >
              <Icon name="phone" size={16} />
              {site.phone.label}
            </a>
          </aside>
        )}
      </section>

      {similar.length > 0 && (
        <section aria-labelledby="similar-title" className="pt-14">
          <h2 id="similar-title" className="mb-6 text-[28px] font-bold sm:text-[30px]">
            Схожі товари
          </h2>
          {/* Сітка як у каталозі (картка однакової ширини скрізь); до 4 товарів — один ряд на десктопі,
              на 3 колонках (md…xl) неповний другий ряд ховаємо */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {similar.map((p, i) => (
              <div key={p.id} className={hideOnThreeCols(i, similar.length) ? "md:max-xl:hidden" : undefined}>
                <ProductCard product={p} tone={toneAt(i)} imageSizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw" />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
