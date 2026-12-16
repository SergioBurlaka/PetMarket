"use client";

// Панель «Ваше замовлення» на /checkout: згорнутий список товарів, підсумок і кнопка підтвердження.

import Link from "next/link";
import type { ReactNode } from "react";

import { cartTexts, deliveryOptions } from "@/config/checkout";
import type { CartItem } from "@/lib/cart/cart";
import { lineTotalKopiyky } from "@/lib/cart/cart";
import { bindUnits, formatPrice } from "@/lib/format";
import { toneAt } from "@/lib/homeView";
import { formatWeight } from "@/lib/weight";

import type { IconName } from "../Icon";
import { ProductImage } from "../ProductImage";
import { toneSoftBg } from "../tones";

/** «2 кг × 1», «500 г», «4 шт» */
const amountText = (item: CartItem) =>
  item.unit === "kg" ? formatWeight(item.grams) : item.packLabel ? `${item.packLabel} × ${item.quantity}` : `${item.quantity} шт`;

type OrderSummaryPanelProps = {
  items: CartItem[];
  /** sku → іконка заглушки, коли фото нема (useCartQuote); ще нема — лапка */
  placeholderIcons: ReadonlyMap<string, IconName>;
  deliveryMethod: keyof typeof deliveryOptions;
  totalKopiyky: number;
  /** Над підсумком: повідомлення про зміну цін, помилку відправки */
  alerts: ReactNode;
  /** Кнопка підтвердження (прив'язана до форми атрибутом form) */
  submit: ReactNode;
};

export function OrderSummaryPanel({ items, placeholderIcons, deliveryMethod, totalKopiyky, alerts, submit }: OrderSummaryPanelProps) {
  const hasWeight = items.some((i) => i.unit === "kg");
  return (
    <aside aria-label="Ваше замовлення" className="flex w-full flex-[1_1_340px] flex-col gap-4 rounded-[28px] border border-line bg-mist p-6 sm:p-7 lg:sticky lg:top-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[22px] font-bold">Ваше замовлення</h2>
        <Link href="/cart" className="text-sm font-semibold text-navy hover:text-coral">
          Змінити
        </Link>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((item, i) => (
          <li key={item.sku} className="flex items-center gap-3 text-sm">
            <span className={`relative flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] ${toneSoftBg[toneAt(i)]}`}>
              <ProductImage
                image={item.image ? { url: item.image, alt: "" } : null}
                placeholderIcon={placeholderIcons.get(item.sku)}
                sizes="52px"
                variant="mini"
              />
            </span>
            <span className="min-w-0 flex-1 text-ink-soft">
              {bindUnits(item.title)}
              <span className="block text-[13px] text-subtle">{bindUnits(amountText(item))}</span>
            </span>
            <strong className="whitespace-nowrap">{formatPrice(lineTotalKopiyky(item))}</strong>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2.5 border-t border-lavender-line pt-3.5 text-[15px] text-ink-soft">
        <span className="flex justify-between gap-4">
          Товари<span>{formatPrice(totalKopiyky)}</span>
        </span>
        <span className="flex justify-between gap-4">
          Доставка<span className="text-right">{deliveryOptions[deliveryMethod].summary}</span>
        </span>
      </div>

      {alerts}

      <div className="flex items-baseline justify-between gap-4 border-t border-lavender-line pt-3.5">
        <span className="text-lg font-bold">Разом</span>
        <span className="text-[30px] font-extrabold">{formatPrice(totalKopiyky)}</span>
      </div>

      {submit}

      {hasWeight && <p className="text-[13px] leading-snug text-subtle">{cartTexts.weightNote}</p>}
    </aside>
  );
}
