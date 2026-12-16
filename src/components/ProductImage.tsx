// Фото товару в кольоровому квадраті — спільне правило для картки в сітці, галереї сторінки товару й кошика.
// Фото не заповнює квадрат: відступ і multiply — білий фон пекшоту «зникає», навколо товару
// видно колір квадрата; прозорі PNG/WebP показуються як є.
// Без фото — заглушка: іконка категорії першого рівня в білому колі (декоративна, назва товару є поруч).

import Image from "next/image";

import { Icon, type IconName } from "./Icon";

type Variant = "card" | "page" | "thumb" | "mini";

type ProductImageProps = {
  image: { url: string; alt: string } | null;
  /** Іконка заглушки, коли фото нема (placeholderIcon); не задано — лапка */
  placeholderIcon?: IconName;
  /** sizes для next/image — залежить від місця на сторінці */
  sizes: string;
  /** Головне фото сторінки товару — завантажувати одразу (LCP) */
  priority?: boolean;
  /** Місце: картка в сітці, велике фото сторінки товару, мініатюра рядка кошика (104px) чи підсумку оформлення (52px) */
  variant?: Variant;
};

// Відступ фото від країв квадрата
const INSET: Record<Variant, string> = { card: "inset-[12%]", page: "inset-[10%]", thumb: "inset-[12%]", mini: "inset-[12%]" };

// Заглушка за макетом: коло біле 60%, іконка navy 55%, тонка лінія
const PLACEHOLDER: Record<Variant, { circle: string; icon: number; stroke: number }> = {
  card: { circle: "size-24", icon: 52, stroke: 1.4 },
  page: { circle: "size-[148px]", icon: 80, stroke: 1.3 },
  thumb: { circle: "size-16", icon: 34, stroke: 1.5 },
  mini: { circle: "size-9", icon: 20, stroke: 1.6 },
};

export function ProductImage({ image, placeholderIcon = "paw", sizes, priority = false, variant = "card" }: ProductImageProps) {
  if (!image) {
    const p = PLACEHOLDER[variant];
    return (
      <span className="flex flex-col items-center gap-3.5">
        {/* Іконка декоративна; підпис на сторінці товару — для всіх, і для читача екрана */}
        <span aria-hidden="true" className={`flex items-center justify-center rounded-full bg-white/60 text-navy/55 ${p.circle}`}>
          <Icon name={placeholderIcon} size={p.icon} strokeWidth={p.stroke} />
        </span>
        {variant === "page" && <span className="text-sm text-muted">Фото скоро з&apos;явиться</span>}
      </span>
    );
  }
  return (
    <div className={`absolute ${INSET[variant]}`}>
      <Image src={image.url} alt={image.alt} fill sizes={sizes} priority={priority} className="object-contain mix-blend-multiply" />
    </div>
  );
}
