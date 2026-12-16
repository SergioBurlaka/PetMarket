"use client";

// Клієнтський: фільтр за твариною. Товари приходять пропсами з серверної сторінки.

import { useState } from "react";

import { HITS_PER_ROW } from "@/config/home";
import { type HitFilter, hideOnThreeCols, toneAt, trimToFullRows } from "@/lib/homeView";
import type { ProductCardView } from "@/lib/productView";

import { ProductCard } from "./ProductCard";

type BestSellersProps = { products: ProductCardView[]; filters: HitFilter[] };

export function BestSellers({ products, filters }: BestSellersProps) {
  const [filter, setFilter] = useState("all");

  // Фон картки — за позицією в повному списку, щоб не «стрибав» при фільтрі
  const cards = products.map((product, index) => ({ product, tone: toneAt(index) }));
  const filtered = filter === "all" ? cards : cards.filter(({ product }) => product.animals.includes(filter));
  // Обрізаємо після фільтра: вкладка показує повні ряди з того, що в неї потрапило (менше ряду — усе)
  const visible = trimToFullRows(filtered, HITS_PER_ROW);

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
                  className={`h-10 pointer-coarse:h-11 rounded-full px-4.5 text-sm transition ${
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

      {/* Колонки як у каталозі — картка однакової ширини скрізь; на 3 колонках неповний ряд ховаємо */}
      <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
        {visible.map(({ product, tone }, index) => (
          <li key={product.id} className={hideOnThreeCols(index, visible.length) ? "md:max-xl:hidden" : undefined}>
            <ProductCard
              product={product}
              tone={tone}
              hideHitBadge
              imageSizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
