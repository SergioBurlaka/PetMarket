"use client";

// Клієнтський: фільтр за твариною. Товари приходять пропсами з серверної сторінки.

import { useState } from "react";

import { HITS_PER_ROW } from "@/config/home";
import { type HitFilter, hideOnThreeCols, toneAt, trimToFullRows } from "@/lib/homeView";
import type { ProductCardView } from "@/lib/productView";

import { ProductCard } from "./ProductCard";
import { ScrollStrip } from "./ScrollStrip";

type BestSellersProps = { products: ProductCardView[]; filters: HitFilter[] };

export function BestSellers({ products, filters }: BestSellersProps) {
  const [filter, setFilter] = useState("all");

  // Фон картки — за позицією в повному списку, щоб не «стрибав» при фільтрі
  const cards = products.map((product, index) => ({ product, tone: toneAt(index) }));
  const filtered = filter === "all" ? cards : cards.filter(({ product }) => product.animals.includes(filter));
  // Обрізаємо після фільтра: вкладка показує повні ряди з того, що в неї потрапило (менше ряду — усе)
  const visible = trimToFullRows(filtered, HITS_PER_ROW);

  return (
    // Телефон (< 768px): блок одразу під стрічкою акцій — менший відступ і заголовок, вкладки — один ряд,
    // що гортається вбік (до краю екрана, як чипи тварин), а не два ряди
    <section aria-labelledby="hits" className="pb-6 pt-7 md:pt-16">
      <div className="mb-3 flex flex-col gap-3 md:mb-6 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-4">
        <h2 id="hits" className="text-[26px] font-bold tracking-tight md:text-4xl">
          Хіти продажів
        </h2>
        {filters.length > 1 && (
          <ScrollStrip
            as="div"
            role="group"
            aria-label="Фільтр за твариною"
            className="-mx-4 gap-2 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:p-0"
          >
            {filters.map((f) => {
              const active = f.id === filter;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.id)}
                  // 44px — на телефоні (max-md) і на сенсорному екрані; 40px — на десктопі з мишею
                  className={`h-10 shrink-0 whitespace-nowrap max-md:h-11 pointer-coarse:h-11 rounded-full px-4.5 text-sm transition ${
                    active ? "bg-navy font-semibold text-white" : "border border-line-strong bg-white font-medium text-navy hover:border-navy"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </ScrollStrip>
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
