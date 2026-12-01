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

/** Плитки категорій на сторінці тварини — як швидкі категорії на головній */
export function CategoryTiles({ items }: { items: CategoryTile[] }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Категорії" className="pb-8">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {items.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className={`flex h-full flex-col items-center gap-2.5 rounded-[22px] px-2.5 py-4.5 text-center text-navy transition hover:-translate-y-0.5 ${toneBg[c.tone]}`}
            >
              <span className="flex size-14 items-center justify-center rounded-full bg-white">
                <Icon name={c.icon} size={26} strokeWidth={1.7} />
              </span>
              <span className="text-sm font-semibold leading-tight">{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
