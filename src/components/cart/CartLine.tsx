"use client";

// Рядок кошика за макетом: фото, бренд, назва, ціна за одиницю, кількість або вага, сума, «Видалити».

import Link from "next/link";

import type { CartItem } from "@/lib/cart/cart";
import { lineTotalKopiyky, MAX_QUANTITY } from "@/lib/cart/cart";
import { removeFromCart, setCartAmount } from "@/lib/cart/store";
import { bindUnits, formatPrice } from "@/lib/format";
import { toneAt } from "@/lib/homeView";

import { Icon, type IconName } from "../Icon";
import { ProductImage } from "../ProductImage";
import { Stepper } from "../product/Stepper";
import { WeightInput } from "../product/WeightInput";
import { toneSoftBg } from "../tones";

/** Посилання на товар; для фасування — одразу з ним вибраним */
export const cartItemHref = (item: CartItem): string =>
  `/product/${item.slug}${item.packLabel ? `?pack=${encodeURIComponent(item.sku)}` : ""}`;

/** «Фасування: 2 кг · 689 ₴», «219 ₴ за 1 кг», «250 ₴ за шт» */
function unitPriceText(item: CartItem): string {
  if (item.unit === "kg") return `${formatPrice(item.priceKopiyky)} за 1 кг`;
  return item.packLabel ? `Фасування: ${item.packLabel} · ${formatPrice(item.priceKopiyky)}` : `${formatPrice(item.priceKopiyky)} за шт`;
}

type CartLineProps = {
  item: CartItem;
  index: number;
  brand: string | null;
  /** Іконка заглушки, коли фото нема (з відповіді сервера); ще нема — лапка */
  placeholderIcon: IconName | undefined;
  /** Ціна, що була в кошику до оновлення з сервера */
  previousPriceKopiyky: number | undefined;
  unavailable: boolean;
};

export function CartLine({ item, index, brand, placeholderIcon, previousPriceKopiyky, unavailable }: CartLineProps) {
  const title = bindUnits(item.title);

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-4 border-b border-line py-[22px]">
      <span className={`relative flex size-[104px] shrink-0 items-center justify-center overflow-hidden rounded-[20px] ${toneSoftBg[toneAt(index)]}`}>
        <ProductImage image={item.image ? { url: item.image, alt: "" } : null} placeholderIcon={placeholderIcon} sizes="104px" variant="thumb" />
      </span>

      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1.5">
        {brand && <span className="text-[13px] text-subtle">{brand}</span>}
        <Link href={cartItemHref(item)} className="text-[17px] font-semibold text-ink hover:text-navy">
          {title}
        </Link>
        <span className="text-sm text-muted">{bindUnits(unitPriceText(item))}</span>
        <span className="flex flex-wrap gap-2 empty:hidden">
          {unavailable && (
            <span className="rounded-full border border-error-line bg-error-soft px-3 py-1 text-xs font-bold text-error-ink">Немає в продажу</span>
          )}
          {!unavailable && previousPriceKopiyky !== undefined && (
            <span className="rounded-full bg-lavender px-3 py-1 text-xs font-bold text-navy">
              Ціну оновлено: було {formatPrice(previousPriceKopiyky)}
            </span>
          )}
          {!unavailable && item.preorder && (
            <span className="rounded-full bg-mist-strong px-3 py-1 text-xs font-bold text-subtle">Під замовлення</span>
          )}
        </span>
      </div>

      {/* Кількість, сума й «Видалити» на мобільному — окремим рядком на всю ширину */}
      <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:w-auto sm:flex-none sm:gap-x-5">
        {item.unit === "kg" ? (
          <WeightInput rules={item} grams={item.grams} onChange={(g) => setCartAmount(item.sku, g)} label={`Вага: ${item.title}`} variant="compact" />
        ) : (
          <Stepper
            label={`Кількість: ${item.title}`}
            onDecrement={() => setCartAmount(item.sku, item.quantity - 1)}
            onIncrement={() => setCartAmount(item.sku, item.quantity + 1)}
            canDecrement={item.quantity > 1}
            canIncrement={item.quantity < MAX_QUANTITY}
          >
            <output aria-live="polite" className="min-w-[72px] text-center text-[17px] font-bold">
              {item.quantity} шт
            </output>
          </Stepper>
        )}

        <span className="ml-auto flex items-center gap-2 sm:gap-5">
          <strong className={`text-right text-xl sm:min-w-[100px] ${unavailable ? "text-subtle line-through" : ""}`}>
            {formatPrice(lineTotalKopiyky(item))}
          </strong>
          <button
            type="button"
            onClick={() => removeFromCart(item.sku)}
            aria-label={`Видалити ${item.title}`}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-subtle transition hover:bg-mist-strong hover:text-coral-ink"
          >
            <Icon name="trash" size={20} />
          </button>
        </span>
      </div>
    </li>
  );
}
