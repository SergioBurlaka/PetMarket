import type { BadgeKind } from "@/lib/productView";

/** Кольори бейджа товару — спільні для картки в сітці й галереї сторінки товару */
export const badgeClass: Record<BadgeKind, string> = {
  hit: "bg-navy text-white",
  promo: "bg-navy text-white",
  new: "bg-white text-navy",
  weight: "bg-pink text-pink-ink",
};
