"use client";

// Кошик у шапці: лічильник позицій і сума з localStorage.
// До гідратації — порожній стан «Кошик», як на сервері: без помилки гідратації.

import Link from "next/link";

import { cartCount, cartSubtotalKopiyky } from "@/lib/cart/cart";
import { useCart } from "@/lib/cart/store";
import { formatPrice } from "@/lib/format";

import { Icon } from "./Icon";

export function CartButton() {
  const cart = useCart();
  const count = cartCount(cart);
  const total = formatPrice(cartSubtotalKopiyky(cart));

  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `Кошик: позицій — ${count}, сума ${total}` : "Кошик порожній"}
      className="flex h-12 items-center gap-2.5 rounded-full bg-lavender pl-3.5 pr-5 font-semibold text-navy hover:bg-lavender-line"
    >
      <span className="relative flex">
        <Icon name="bag" size={22} />
        {count > 0 && (
          <span className="absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral-ink px-1 text-[11px] font-bold text-white">
            {count}
          </span>
        )}
      </span>
      <span className="whitespace-nowrap">{count > 0 ? total : "Кошик"}</span>
    </Link>
  );
}
