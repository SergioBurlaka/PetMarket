"use client";

// Серце в шапці: лічильник обраного з localStorage, посилання на /favorites.
// До гідратації — без лічильника, як на сервері: без помилки гідратації.

import Link from "next/link";
import { usePathname } from "next/navigation";

import { productsCount } from "@/lib/catalog/text";
import { favoritesBadge } from "@/lib/favorites/favorites";
import { useFavorites } from "@/lib/favorites/store";

import { Icon } from "./Icon";

export function FavoritesButton() {
  const count = useFavorites().length;
  const badge = favoritesBadge(count);
  const current = usePathname() === "/favorites";

  return (
    <Link
      href="/favorites"
      aria-label={count > 0 ? `Обране, ${productsCount(count)}` : "Обране"}
      aria-current={current ? "page" : undefined}
      className={`flex size-11 items-center justify-center rounded-full sm:size-12 ${
        current ? "bg-pink-soft text-coral" : "text-navy hover:bg-mist-strong"
      }`}
    >
      <span className="relative flex">
        {/* На сторінці «Обране» серце залите (як у картці товару в обраному) */}
        <Icon name="heart" size={22} className={current ? "fill-current" : undefined} />
        {badge && (
          <span className="absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral-ink px-1 text-[11px] font-bold text-white">
            {badge}
          </span>
        )}
      </span>
    </Link>
  );
}
