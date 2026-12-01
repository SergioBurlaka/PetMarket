"use client";

import { useState } from "react";
import { products, type Animal, type Badge, type Product } from "@/data/home";
import { formatPrice } from "@/lib/format";
import { Icon } from "./Icon";
import { toneSoftBg } from "./tones";

const filters: { id: Animal | "all"; label: string }[] = [
  { id: "all", label: "Усі" },
  { id: "dog", label: "Собакам" },
  { id: "cat", label: "Котам" },
  { id: "rodent", label: "Гризунам" },
  { id: "parrot", label: "Папугам" },
];

const badgeStyle: Record<Badge, { label: string; className: string }> = {
  hit: { label: "Хіт", className: "bg-navy text-white" },
  promo: { label: "Акція", className: "bg-navy text-white" },
  new: { label: "Новинка", className: "bg-white text-navy" },
  weight: { label: "На вагу", className: "bg-pink text-pink-ink" },
};

function badgeLabel(p: Product) {
  return p.badgeText ?? badgeStyle[p.badge].label;
}

export function BestSellers() {
  const [filter, setFilter] = useState<Animal | "all">("all");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const visible = filter === "all" ? products : products.filter((p) => p.animals.includes(filter));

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
      </div>

      <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-6">
        {visible.map((p) => {
          const isFav = favorites.has(p.id);
          return (
            <li key={p.id}>
              <article className="flex flex-col gap-3">
                <div className={`relative flex aspect-square items-center justify-center rounded-3xl ${toneSoftBg[p.tone]}`}>
                  <span className={`absolute left-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-bold ${badgeStyle[p.badge].className}`}>
                    {badgeLabel(p)}
                  </span>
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
                  {/* TODO: next/image з фото товару */}
                  <span className="text-[13px] text-muted">Фото товару</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] text-subtle">{p.brand}</span>
                  <h3 className="min-h-[43px] font-medium leading-snug">{p.name}</h3>
                  <span className={`flex items-center gap-1.5 text-[13px] ${p.stockLabel === "В наявності" ? "text-[#1f7a3a]" : "text-muted"}`}>
                    {p.stockLabel === "В наявності" && <Icon name="check" size={14} strokeWidth={2.2} />}
                    {p.stockLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xl font-bold">{formatPrice(p.priceKopiyky, p.unit)}</span>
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
