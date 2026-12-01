"use client";

// Картка товару в сітці — спільна для головної («Хіти») і каталогу.
// Клієнтська лише через кнопку «обране» (поки без збереження — окреме завдання).

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import type { Tone } from "@/lib/homeView";
import type { BadgeKind, ProductCardView } from "@/lib/productView";

import { Icon } from "./Icon";
import { toneSoftBg } from "./tones";

const badgeClass: Record<BadgeKind, string> = {
  hit: "bg-navy text-white",
  promo: "bg-navy text-white",
  new: "bg-white text-navy",
  weight: "bg-pink text-pink-ink",
};

type ProductCardProps = {
  product: ProductCardView;
  /** Фон квадрата з фото — з ротації pink → lavender → powder */
  tone: Tone;
  /** sizes для next/image — залежить від сітки, у якій стоїть картка */
  imageSizes: string;
};

export function ProductCard({ product: p, tone, imageSizes }: ProductCardProps) {
  const [isFav, setIsFav] = useState(false);

  return (
    <article className="flex flex-col gap-3">
      <div className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl ${toneSoftBg[tone]}`}>
        {p.image ? (
          // Фото не заповнює квадрат: відступ і multiply — білий фон пекшоту «зникає»,
          // навколо товару видно колір квадрата; прозорі PNG/WebP показуються як є
          <div className="absolute inset-[12%]">
            <Image src={p.image.url} alt={p.image.alt} fill sizes={imageSizes} className="object-contain mix-blend-multiply" />
          </div>
        ) : (
          <span className="text-[13px] text-muted">Фото товару</span>
        )}
        {p.badge && (
          <span className={`absolute left-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-bold ${badgeClass[p.badge.kind]}`}>
            {p.badge.label}
          </span>
        )}
        <button
          type="button"
          aria-label={isFav ? "Прибрати з обраного" : "Додати в обране"}
          aria-pressed={isFav}
          onClick={() => setIsFav((v) => !v)}
          className={`absolute right-2.5 top-2.5 flex size-11 items-center justify-center rounded-full bg-white transition ${
            isFav ? "text-coral" : "text-navy hover:text-coral"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={isFav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />
          </svg>
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        {p.brand && <span className="text-[13px] text-subtle">{p.brand}</span>}
        <h3 className="min-h-[43px] font-medium leading-snug">
          <Link href={p.href} className="hover:text-navy">
            {p.title}
          </Link>
        </h3>
        <span className={`flex items-center gap-1.5 text-[13px] ${p.inStock ? "text-success" : "text-subtle"}`}>
          {p.inStock && <Icon name="check" size={14} strokeWidth={2.2} />}
          {p.inStock ? "В наявності" : "Під замовлення"}
        </span>
      </div>
      {/* Ціна й кнопка не розриваються всередині; у вузькій картці кнопка переходить під ціну */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-col whitespace-nowrap">
          {p.oldPrice && <s className="text-[13px] text-subtle">{p.oldPrice}</s>}
          <span className={`text-xl font-bold ${p.oldPrice ? "text-coral-ink" : ""}`}>{p.price}</span>
        </span>
        {/* Кошик — окреме завдання; «Замовити» — для товару під замовлення */}
        <button
          type="button"
          className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-4.5 text-sm font-semibold ${
            p.inStock ? "bg-navy text-white hover:bg-navy/90" : "bg-lavender text-navy hover:bg-lavender-line"
          }`}
        >
          <Icon name="plus" size={16} strokeWidth={2} />
          {p.inStock ? "У кошик" : "Замовити"}
        </button>
      </div>
    </article>
  );
}
