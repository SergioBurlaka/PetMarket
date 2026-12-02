"use client";

// Блок купівлі сторінки товару: бренд, назва, артикул і наявність, фасування або вага,
// ціна, кількість, «У кошик» / «Замовити», «обране», доставка.
// Обране фасування — у ?pack={sku}, щоб посиланням можна було поділитися.

import Link from "next/link";
import { useState } from "react";

import { deliveryOptions, weightNote } from "@/config/product";
import type { CartItem } from "@/lib/cart/cart";
import { MAX_QUANTITY } from "@/lib/cart/cart";
import { addToCart } from "@/lib/cart/store";
import { bindUnits, formatPrice } from "@/lib/format";
import type { Pack, ProductPageView, Sale } from "@/lib/productPage";
import { formatUnitPrice, formatWeight, normalizeGrams, weightTotalKopiyky } from "@/lib/weight";

import { FavoriteButton } from "../FavoriteButton";
import { Icon } from "../Icon";
import { toneBg } from "../tones";
import { Stepper } from "./Stepper";
import { WeightPicker } from "./WeightPicker";

type BuyBoxProps = {
  product: Pick<ProductPageView, "id" | "slug" | "title" | "sku" | "brand" | "sale">;
  /** Мініатюра для кошика */
  image: string | null;
  /** Фасування, вибране на сервері (з ?pack або за замовчуванням) */
  initialPackSku: string | null;
};

/** Типова вага для старту: 500 г, якщо це дозволено правилами товару, інакше мінімум */
const startGrams = (sale: Extract<Sale, { kind: "weight" }>) => normalizeGrams(Math.max(500, sale.minGrams), sale);

export function BuyBox({ product, image, initialPackSku }: BuyBoxProps) {
  const { sale } = product;

  const packs = sale.kind === "packs" ? sale.packs : [];
  const [packSku, setPackSku] = useState(initialPackSku);
  const pack: Pack | null = packs.find((p) => p.sku === packSku) ?? packs[0] ?? null;

  const [quantity, setQuantity] = useState(1);
  const [grams, setGrams] = useState(sale.kind === "weight" ? startGrams(sale) : 0);

  // Те, що показується зараз: обране фасування або сам товар
  const current =
    sale.kind === "packs" && pack
      ? { sku: pack.sku, priceKopiyky: pack.priceKopiyky, oldPriceKopiyky: pack.oldPriceKopiyky, inStock: pack.inStock }
      : sale.kind === "packs"
        ? null
        : sale;
  if (!current) return null;

  const choosePack = (sku: string) => {
    setPackSku(sku);
    // history.replaceState, а не router.replace: Next синхронізує URL зі своїм роутером без
    // повторного серверного рендеру — фасування вже вибране на клієнті. Інші параметри (utm_*) зберігаються.
    const url = new URL(window.location.href);
    url.searchParams.set("pack", sku);
    window.history.replaceState(null, "", url);
  };

  const cartItem = (): CartItem => {
    const base = {
      sku: current.sku,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      packLabel: pack?.label ?? null,
      image,
      priceKopiyky: current.priceKopiyky,
      preorder: !current.inStock,
    };
    return sale.kind === "weight"
      ? { ...base, unit: "kg", grams, minGrams: sale.minGrams, stepGrams: sale.stepGrams }
      : { ...base, unit: "piece", quantity };
  };

  const buttonLabel = current.inStock ? "У кошик" : "Замовити";
  const addButton = (className: string) => (
    <button
      type="button"
      onClick={() => addToCart(cartItem())}
      className={`flex items-center justify-center gap-2.5 rounded-full font-bold transition ${
        current.inStock ? "bg-navy text-white hover:bg-navy/90" : "bg-lavender text-navy hover:bg-lavender-line"
      } ${className}`}
    >
      <Icon name="bag" size={20} />
      {buttonLabel}
    </button>
  );

  const totalKopiyky =
    sale.kind === "weight" ? weightTotalKopiyky(sale.priceKopiyky, grams) : current.priceKopiyky * quantity;
  const unitPrice = sale.kind === "packs" && pack?.unitPrice ? formatUnitPrice(pack.unitPrice) : null;

  return (
    <section aria-label="Купівля" className="flex min-w-0 flex-col gap-[22px]">
      <div className="flex flex-col gap-2.5">
        {product.brand &&
          (product.brand.href ? (
            <Link href={product.brand.href} className="self-start text-[15px] font-semibold text-subtle hover:text-navy">
              {product.brand.name}
            </Link>
          ) : (
            <span className="text-[15px] font-semibold text-subtle">{product.brand.name}</span>
          ))}
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.5px] sm:text-4xl">{bindUnits(product.title)}</h1>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-subtle">
          <span>Артикул: {current.sku}</span>
          <span className={`flex items-center gap-1 font-semibold ${current.inStock ? "text-success" : "text-subtle"}`}>
            {current.inStock && <Icon name="check" size={15} strokeWidth={2.2} />}
            {current.inStock ? "В наявності" : "Під замовлення"}
          </span>
        </div>
      </div>

      {sale.kind === "packs" && pack && <PackPicker packs={packs} selected={pack.sku} onSelect={choosePack} />}

      {sale.kind === "weight" ? (
        <>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className={`text-[40px] font-extrabold leading-none tracking-[-1px] ${current.oldPriceKopiyky ? "text-coral-ink" : ""}`}>
              {formatPrice(sale.priceKopiyky)}
            </span>
            {current.oldPriceKopiyky && <s className="text-lg text-subtle">{formatPrice(current.oldPriceKopiyky)}</s>}
            <span className="text-[15px] text-subtle">за 1 кг</span>
            <span className="rounded-full bg-pink px-3 py-1 text-xs font-bold text-pink-ink">На вагу</span>
          </div>
          <WeightPicker rules={sale} grams={grams} onChange={setGrams} />
          <div className="flex flex-col gap-3.5 rounded-3xl bg-mist p-6">
            <p className="flex flex-wrap items-baseline justify-between gap-2 text-[15px] text-muted">
              <span>
                {formatWeight(grams)} × {formatPrice(sale.priceKopiyky, "kg")}
              </span>
              <strong aria-live="polite" className="text-[22px] text-ink">
                {formatPrice(totalKopiyky)}
              </strong>
            </p>
            <div className="flex gap-3">
              {addButton("h-14 flex-1 text-base")}
              <FavoriteButton productId={product.id} variant="page" />
            </div>
            <p className="text-[13px] leading-snug text-subtle">{weightNote}</p>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
            <span className={`text-[40px] font-extrabold leading-none tracking-[-1px] ${current.oldPriceKopiyky ? "text-coral-ink" : ""}`}>
              {formatPrice(current.priceKopiyky)}
            </span>
            {current.oldPriceKopiyky && <s className="text-lg text-subtle">{formatPrice(current.oldPriceKopiyky)}</s>}
            {unitPrice && <span className="text-[15px] text-subtle">{unitPrice}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Stepper
              label="Кількість"
              onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
              onIncrement={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              canDecrement={quantity > 1}
              canIncrement={quantity < MAX_QUANTITY}
            >
              <output aria-live="polite" className="min-w-[72px] text-center text-[17px] font-bold">
                {quantity} шт
              </output>
            </Stepper>
            {addButton("h-14 min-w-[200px] flex-1 text-[17px]")}
            <FavoriteButton productId={product.id} variant="page" />
          </div>
        </>
      )}

      <ul className="flex flex-col gap-3.5 rounded-3xl border border-line bg-mist px-[22px] py-5">
        {deliveryOptions.map((d) => (
          <li key={d.title} className="flex items-start gap-3.5">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-navy ${toneBg[d.tone]}`}>
              <Icon name={d.icon} size={20} />
            </span>
            <span className="flex flex-col gap-0.5">
              <strong className="text-[15px]">{d.title}</strong>
              <span className="text-sm text-muted">{d.text}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* Мобільний: ціна й кнопка завжди під рукою внизу екрана */}
      <div data-sticky-buy className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white px-4 py-3 lg:hidden">
        <span className="flex flex-col leading-tight">
          <span className="text-[13px] text-subtle">
            {sale.kind === "weight" ? formatWeight(grams) : `${quantity} шт`}
          </span>
          <strong className="whitespace-nowrap text-xl">{formatPrice(totalKopiyky)}</strong>
        </span>
        {addButton("h-12 flex-1 text-base")}
      </div>
    </section>
  );
}

type PackPickerProps = { packs: Pack[]; selected: string; onSelect: (sku: string) => void };

/** Фасування картками-радіо: нативні radio дають ←/→ і Tab без власного коду */
function PackPicker({ packs, selected, onSelect }: PackPickerProps) {
  return (
    // fieldset з legend — уже підписана група; role="radiogroup" уточнює її тип без повторного оголошення
    <fieldset role="radiogroup" className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-[15px] font-bold">Фасування</legend>
      <div className="flex flex-wrap gap-2.5">
        {packs.map((p) => {
          const isSelected = p.sku === selected;
          return (
            <label
              key={p.sku}
              className={`flex min-w-[130px] flex-[1_1_140px] cursor-pointer flex-col gap-1 rounded-[18px] px-4 py-3.5 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy ${
                isSelected ? "border-2 border-navy bg-mist" : "border border-line-strong bg-white hover:border-navy"
              } ${p.inStock ? "" : "opacity-60"}`}
            >
              <input
                type="radio"
                name="pack"
                value={p.sku}
                checked={isSelected}
                onChange={() => onSelect(p.sku)}
                className="sr-only"
              />
              <span className="text-base font-bold">{bindUnits(p.label)}</span>
              <span className="flex flex-wrap items-baseline gap-x-1.5 text-[15px] text-navy">
                {formatPrice(p.priceKopiyky)}
                {p.oldPriceKopiyky && <s className="text-[13px] text-subtle">{formatPrice(p.oldPriceKopiyky)}</s>}
              </span>
              <span className={`text-xs ${p.inStock ? "text-success" : "text-subtle"}`}>{p.inStock ? "В наявності" : "Під замовлення"}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
