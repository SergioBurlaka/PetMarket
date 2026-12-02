"use client";

// Картка товару в сітці — спільна для головної («Хіти»), каталогу й «Схожих товарів».
// Клієнтська через «обране» й кнопку кошика (обидва стани — у localStorage).

import Link from "next/link";

import { addToCart } from "@/lib/cart/store";
import { bindUnits } from "@/lib/format";
import type { Tone } from "@/lib/homeView";
import type { ProductCardView } from "@/lib/productView";

import { badgeClass } from "./badges";
import { FavoriteButton } from "./FavoriteButton";
import { Icon } from "./Icon";
import { ProductImage } from "./ProductImage";
import { toneSoftBg } from "./tones";

type ProductCardProps = {
  product: ProductCardView;
  /** Фон квадрата з фото — з ротації pink → lavender → powder */
  tone: Tone;
  /** sizes для next/image — залежить від сітки, у якій стоїть картка */
  imageSizes: string;
};

const CARD_FOCUS =
  "has-[a[data-card-link]:focus-visible]:outline-2 has-[a[data-card-link]:focus-visible]:outline-offset-4 has-[a[data-card-link]:focus-visible]:outline-navy";

export function ProductCard({ product: p, tone, imageSizes }: ProductCardProps) {
  const quick = p.quickAdd;
  const label = p.inStock ? "У кошик" : "Замовити";
  // relative z-10 — кнопка над розтягнутим посиланням картки
  const buttonClass = `relative z-10 flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-4.5 text-sm font-semibold ${
    p.inStock ? "bg-navy text-white hover:bg-navy/90" : "bg-lavender text-navy hover:bg-lavender-line"
  }`;

  return (
    // Уся картка веде на товар: посилання-назва розтягнуте псевдоелементом ::after на весь article
    // (він — найближчий позиціонований предок). Кнопки лежать вище (z-10) і роблять свою дію.
    // Рамка фокусу — навколо всієї картки, коли фокус на посиланні-назві (has-[…]).
    // h-full + mt-auto у рядку ціни: картки в ряду сітки мають кнопки на одному рівні, з брендом чи без
    <article
      className={`group relative flex h-full cursor-pointer flex-col gap-3 rounded-3xl ${CARD_FOCUS}`}
    >
      <div className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl ${toneSoftBg[tone]}`}>
        {/* Наведення: фото трохи збільшується всередині квадрата (без анімації при reduced motion) */}
        <div className="absolute inset-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
          <ProductImage image={p.image} sizes={imageSizes} />
        </div>
        {p.badge && (
          <span className={`absolute left-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-bold ${badgeClass[p.badge.kind]}`}>
            {p.badge.label}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        {/* Рядок бренду є завжди (порожній — без бренду), а назва — рівно 2 рядки: картки в ряду однакові */}
        <span className="min-h-5 truncate text-[13px] leading-5 text-subtle">{p.brand}</span>
        <h3 className="line-clamp-2 min-h-[43px] font-medium leading-snug">
          {/* line-clamp дає h3 overflow: hidden, але ::after не обрізається: його контейнер — article, а не h3 */}
          <Link
            href={p.href}
            title={p.title}
            data-card-link
            className="group-hover:text-navy focus-visible:outline-none after:absolute after:inset-0 after:rounded-3xl after:content-['']"
          >
            {bindUnits(p.title)}
          </Link>
        </h3>
        <span className={`flex items-center gap-1.5 text-[13px] ${p.inStock ? "text-success" : "text-subtle"}`}>
          {p.inStock && <Icon name="check" size={14} strokeWidth={2.2} />}
          {p.inStock ? "В наявності" : "Під замовлення"}
        </span>
      </div>
      {/* «Обране» — після назви в DOM, щоб Tab ішов назва → обране → кошик; на екрані — у куті фото */}
      <FavoriteButton productId={p.id} variant="card" />
      {/* Ціна й кнопка не розриваються всередині; у вузькій картці кнопка переходить під ціну */}
      {/* items-end: картка зі старою ціною (вищий блок ціни) не піднімає кнопку над сусідніми */}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
        <span className="flex flex-col whitespace-nowrap">
          {p.oldPrice && <s className="text-[13px] text-subtle">{p.oldPrice}</s>}
          <span className={`text-xl font-bold ${p.oldPrice ? "text-coral-ink" : ""}`}>{p.price}</span>
        </span>
        {quick ? (
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              addToCart({
                unit: "piece",
                quantity: 1,
                sku: quick.sku,
                productId: p.id,
                slug: quick.slug,
                title: p.title,
                packLabel: null,
                image: p.image?.url ?? null,
                priceKopiyky: quick.priceKopiyky,
                preorder: !p.inStock,
              })
            }
          >
            <Icon name="plus" size={16} strokeWidth={2} />
            {label}
          </button>
        ) : (
          // Фасування чи вага — вибирають на сторінці товару
          <Link href={p.href} className={buttonClass} aria-label={`${label}: ${p.title} — вибрати фасування чи вагу`}>
            <Icon name="plus" size={16} strokeWidth={2} />
            {label}
          </Link>
        )}
      </div>
    </article>
  );
}
