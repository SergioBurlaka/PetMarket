"use client";

// Клієнтський: фільтр за твариною й «обране». Товари приходять пропсами з серверної сторінки.

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { type HitFilter, toneAt } from "@/lib/homeView";
import type { BadgeKind, ProductCardView } from "@/lib/productView";

import { Icon } from "./Icon";
import { toneSoftBg } from "./tones";

const badgeClass: Record<BadgeKind, string> = {
  hit: "bg-navy text-white",
  promo: "bg-navy text-white",
  new: "bg-white text-navy",
  weight: "bg-pink text-pink-ink",
};

type BestSellersProps = { products: ProductCardView[]; filters: HitFilter[] };

export function BestSellers({ products, filters }: BestSellersProps) {
  const [filter, setFilter] = useState("all");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Фон картки — за позицією в повному списку, щоб не «стрибав» при фільтрі
  const cards = products.map((product, index) => ({ product, tone: toneAt(index) }));
  const visible = filter === "all" ? cards : cards.filter(({ product }) => product.animals.includes(filter));

  const toggleFavorite = (id: string) =>
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section aria-labelledby="hits" className="pb-6 pt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h2 id="hits" className="text-4xl font-bold tracking-tight">
          Хіти продажів
        </h2>
        {filters.length > 1 && (
          <div role="group" aria-label="Фільтр за твариною" className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = f.id === filter;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.id)}
                  className={`h-10 rounded-full px-4.5 text-sm transition ${
                    active ? "bg-navy font-semibold text-white" : "border border-line-strong bg-white font-medium text-navy hover:border-navy"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-6">
        {visible.map(({ product: p, tone }) => {
          const isFav = favorites.has(p.id);
          return (
            <li key={p.id}>
              <article className="flex flex-col gap-3">
                <div className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl ${toneSoftBg[tone]}`}>
                  {p.image ? (
                    <Image
                      src={p.image.url}
                      alt={p.image.alt}
                      fill
                      sizes="(min-width: 1280px) 220px, (min-width: 768px) 33vw, 50vw"
                      className="object-cover"
                    />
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
                    onClick={() => toggleFavorite(p.id)}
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
                  <span className={`flex items-center gap-1.5 text-[13px] ${p.inStock ? "text-[#1f7a3a]" : "text-subtle"}`}>
                    {p.inStock && <Icon name="check" size={14} strokeWidth={2.2} />}
                    {p.inStock ? "В наявності" : "Під замовлення"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex flex-col">
                    {p.oldPrice && <s className="text-[13px] text-subtle">{p.oldPrice}</s>}
                    <span className={`text-xl font-bold ${p.oldPrice ? "text-coral-ink" : ""}`}>{p.price}</span>
                  </span>
                  {/* Кошик — у наступних завданнях */}
                  <button type="button" className="flex h-11 items-center gap-2 rounded-full bg-navy px-4.5 text-sm font-semibold text-white hover:bg-navy/90">
                    <Icon name="plus" size={16} strokeWidth={2} />
                    У кошик
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
