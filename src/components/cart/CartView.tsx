"use client";

// Сторінка кошика: позиції з localStorage, ціни й наявність — з сервера (useCartQuote).
// До гідратації — заглушка: серверний знімок кошика порожній, «Кошик порожній» блимнув би.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { cartTexts } from "@/config/checkout";
import { cartSubtotalKopiyky } from "@/lib/cart/cart";
import { clearCart, useCart, useIsClient } from "@/lib/cart/store";
import { productsCount } from "@/lib/catalog/text";
import { formatPrice } from "@/lib/format";

import { ClearListButton } from "../ClearListButton";
import { Icon } from "../Icon";
import { CartLine } from "./CartLine";
import { useCartQuote } from "./useCartQuote";

export function CartView() {
  const isClient = useIsClient();
  const cart = useCart();
  const quote = useCartQuote(cart, isClient);
  const [announcement, setAnnouncement] = useState("");
  // Після «Так, очистити» кнопки зникають разом зі списком — фокус переводимо на порожній стан
  const [cleared, setCleared] = useState(false);

  const available = cart.items.filter((i) => !quote.unavailable.has(i.sku));
  const blocked = available.length < cart.items.length;
  const subtotal = cartSubtotalKopiyky({ items: available });
  const hasWeight = available.some((i) => i.unit === "kg");

  return (
    <>
      <div className="flex items-baseline gap-3.5 pb-6 pt-1">
        <h1 className="text-[32px] font-bold leading-tight sm:text-[40px]">Кошик</h1>
        {isClient && cart.items.length > 0 && <span className="text-base text-subtle">{productsCount(cart.items.length)}</span>}
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {!isClient ? (
        <p className="min-h-60 text-muted">Завантажуємо кошик…</p>
      ) : cart.items.length === 0 ? (
        <EmptyCart focusOnMount={cleared} />
      ) : (
        <div className="flex flex-wrap items-start gap-10">
          <section aria-label="Товари в кошику" className="min-w-0 flex-[2_1_620px]">
            <ul className="border-t border-line">
              {cart.items.map((item, i) => (
                <CartLine
                  key={item.sku}
                  item={item}
                  index={i}
                  brand={quote.brands.get(item.sku) ?? null}
                  placeholderIcon={quote.placeholderIcons.get(item.sku)}
                  previousPriceKopiyky={quote.priceChanged.get(item.sku)}
                  unavailable={quote.unavailable.has(item.sku)}
                />
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
              <Link href="/catalog" className="flex items-center gap-2 font-semibold text-navy hover:text-coral">
                <Icon name="back" size={18} strokeWidth={2} />
                Продовжити покупки
              </Link>
              <ClearListButton
                texts={cartTexts.clear}
                onClear={() => {
                  setCleared(true);
                  clearCart();
                }}
                announce={setAnnouncement}
              />
            </div>
          </section>

          <aside aria-label="Разом" className="flex w-full flex-[1_1_340px] flex-col gap-4 rounded-[28px] border border-line bg-mist p-6 sm:p-7 lg:sticky lg:top-6">
            <h2 className="text-[22px] font-bold">Ваше замовлення</h2>
            {quote.status === "error" && <p className="text-sm text-muted">{cartTexts.quoteError}</p>}
            <div className="flex justify-between gap-4 text-base text-ink-soft">
              <span>Товари ({available.length})</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between gap-4 text-base text-ink-soft">
              <span>Доставка</span>
              <span className="text-right">на наступному кроці</span>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-lavender-line pt-4">
              <span className="text-lg font-bold">Разом</span>
              <span aria-live="polite" className="text-[30px] font-extrabold">
                {formatPrice(subtotal)}
              </span>
            </div>
            {blocked ? (
              <>
                <span aria-disabled="true" className="flex h-14 items-center justify-center rounded-full bg-navy/40 text-[17px] font-bold text-white">
                  Оформити замовлення
                </span>
                <p role="status" className="text-sm font-semibold text-error-ink">
                  {cartTexts.unavailableNote}
                </p>
              </>
            ) : (
              <Link
                href="/checkout"
                className="flex h-14 items-center justify-center rounded-full bg-navy text-[17px] font-bold text-white transition hover:bg-navy/90"
              >
                Оформити замовлення
              </Link>
            )}
            {hasWeight && <p className="text-sm text-muted">{cartTexts.weightNote}</p>}
            <p className="flex items-start gap-2.5 text-sm leading-snug text-muted">
              <Icon name="info" size={18} className="shrink-0 text-navy" />
              {cartTexts.paymentNote}
            </p>
          </aside>
        </div>
      )}
    </>
  );
}

function EmptyCart({ focusOnMount }: { focusOnMount: boolean }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
  }, [focusOnMount]);

  return (
    <section className="flex flex-col items-center gap-3.5 rounded-[28px] border border-line px-6 py-12 text-center">
      <span className="flex size-24 items-center justify-center rounded-[28px] bg-pink text-navy">
        <Icon name="bag" size={44} strokeWidth={1.6} />
      </span>
      <h2 ref={headingRef} tabIndex={-1} className="text-[26px] font-bold outline-none">
        {cartTexts.emptyTitle}
      </h2>
      <p className="text-base text-ink-soft">{cartTexts.emptyText}</p>
      <Link href="/catalog" className="mt-1 flex h-[50px] items-center rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
        До каталогу
      </Link>
    </section>
  );
}
