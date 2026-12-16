"use client";

// Галерея сторінки товару: велике фото в кольоровому квадраті + до 6 мініатюр.
// Десктоп — мініатюри стовпчиком ліворуч, мобільний — стрічкою під фото. ←/→ на головному фото гортають.

import Image from "next/image";
import { type KeyboardEvent, useState } from "react";

import { type Tone, toneAt } from "@/lib/homeView";
import type { GalleryImage } from "@/lib/productPage";
import type { ProductCardView } from "@/lib/productView";

import { badgeClass } from "../badges";
import type { IconName } from "../Icon";
import { ProductImage } from "../ProductImage";
import { toneSoftBg } from "../tones";

/** Більше мініатюр не показуємо: решта фото в адмінці — для майбутніх сторінок */
const MAX_IMAGES = 6;

type ProductGalleryProps = {
  images: GalleryImage[];
  title: string;
  badge: ProductCardView["badge"];
  /** Індекс тону з ротації — стабільний для товару (за id) */
  toneIndex: number;
  /** Іконка заглушки, коли фото нема — категорія першого рівня */
  placeholderIcon: IconName;
};

export function ProductGallery({ images: all, title, badge, toneIndex, placeholderIcon }: ProductGalleryProps) {
  const images = all.slice(0, MAX_IMAGES);
  const [active, setActive] = useState(0);
  const tone: Tone = toneAt(toneIndex);
  const current = images[active] ?? null;
  const hasMany = images.length > 1;

  const onKeyDown = (e: KeyboardEvent) => {
    if (!hasMany) return;
    if (e.key === "ArrowRight") setActive((i) => (i + 1) % images.length);
    else if (e.key === "ArrowLeft") setActive((i) => (i - 1 + images.length) % images.length);
    else return;
    e.preventDefault();
  };

  return (
    <section aria-label="Галерея товару" className="flex min-w-0 flex-col gap-4 lg:flex-row-reverse">
      <div
        // Фокус на фото потрібен лише для гортання стрілками, коли фото кілька
        tabIndex={hasMany ? 0 : undefined}
        role={hasMany ? "group" : undefined}
        aria-roledescription={hasMany ? "галерея" : undefined}
        aria-label={hasMany ? `Фото ${active + 1} з ${images.length}. Стрілки ← → гортають фото` : undefined}
        onKeyDown={onKeyDown}
        className={`relative flex aspect-square min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[32px] ${toneSoftBg[tone]} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy`}
      >
        <ProductImage
          image={current ? { url: current.full.url, alt: current.alt } : null}
          placeholderIcon={placeholderIcon}
          sizes="(min-width: 1360px) 560px, (min-width: 1024px) 42vw, 100vw"
          priority
          variant="page"
        />
        {/* «На вагу» вже є біля ціни (BuyBox) — на фото не дублюємо */}
        {badge && badge.kind !== "weight" && (
          <span className={`absolute left-5 top-5 rounded-full px-3.5 py-1.5 text-[13px] font-bold ${badgeClass[badge.kind]}`}>
            {badge.label}
          </span>
        )}
      </div>

      {hasMany && (
        <ul className="flex gap-3 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Мініатюри">
          {images.map((img, i) => (
            <li key={img.full.url} className="shrink-0">
              <button
                type="button"
                aria-label={`Фото ${i + 1}: ${img.alt || title}`}
                aria-current={i === active ? "true" : undefined}
                onClick={() => setActive(i)}
                className={`relative block size-[72px] overflow-hidden rounded-[18px] lg:size-[88px] ${toneSoftBg[toneAt(toneIndex + i)]} ${
                  i === active ? "border-2 border-navy" : "border border-line hover:border-line-strong"
                }`}
              >
                <span className="absolute inset-[10%]">
                  <Image src={img.thumb.url} alt="" fill sizes="88px" className="object-contain mix-blend-multiply" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
