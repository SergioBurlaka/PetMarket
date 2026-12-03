import Link from "next/link";

import type { Tone } from "@/lib/homeView";

import { Icon, type IconName } from "../Icon";
import { toneBg } from "../tones";

export type SubnavItem = { label: string; href: string; active?: boolean };

/** Чипи підкатегорій: активна — pink, інші — mist-strong */
export function SubcategoryChips({ items }: { items: SubnavItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Підкатегорії" className="pb-7">
      <ul className="flex flex-wrap gap-2.5">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex h-11 items-center rounded-full px-[18px] text-navy transition ${
                item.active ? "bg-pink font-semibold" : "bg-mist-strong font-medium hover:bg-lavender"
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type CategoryTile = { label: string; href: string; icon: IconName; tone: Tone };

/** На мобільному (< 640px) у компактному вигляді — 3 в ряд і лише перші 6 плиток (два повні ряди) */
const COMPACT_MOBILE_LIMIT = 6;

type CategoryTilesProps = {
  items: CategoryTile[];
  /** Компактні плитки (пошук «нічого не знайшли»): дрібніші й по 3 в ряд на мобільному */
  compact?: boolean;
  /** id заголовка над плитками — для aria-labelledby; без нього підпис «Категорії» */
  labelledBy?: string;
};

/** Плитки категорій на сторінці тварини й у порожньому пошуку — як швидкі категорії на головній */
export function CategoryTiles({ items, compact = false, labelledBy }: CategoryTilesProps) {
  if (items.length === 0) return null;
  return (
    <nav aria-label={labelledBy ? undefined : "Категорії"} aria-labelledby={labelledBy} className="pb-8">
      <ul className={`grid sm:grid-cols-4 sm:gap-3 xl:grid-cols-8 ${compact ? "grid-cols-3 gap-2" : "grid-cols-2 gap-3"}`}>
        {items.map((c, i) => (
          <li key={c.href} className={compact && i >= COMPACT_MOBILE_LIMIT ? "max-sm:hidden" : undefined}>
            <Link
              href={c.href}
              className={`flex h-full flex-col items-center text-center text-navy transition hover:-translate-y-0.5 ${toneBg[c.tone]} ${
                compact ? "gap-2 rounded-[18px] px-1.5 py-3.5 sm:gap-2.5 sm:rounded-[22px] sm:px-2.5 sm:py-4.5" : "gap-2.5 rounded-[22px] px-2.5 py-4.5"
              }`}
            >
              <span className={`flex items-center justify-center rounded-full bg-white ${compact ? "size-11 sm:size-14" : "size-14"}`}>
                <Icon name={c.icon} size={compact ? 22 : 26} strokeWidth={1.7} />
              </span>
              <span className={`font-semibold leading-tight ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
