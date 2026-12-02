// Фото товару в кольоровому квадраті — спільне правило для картки в сітці й галереї сторінки товару.
// Фото не заповнює квадрат: відступ і multiply — білий фон пекшоту «зникає», навколо товару
// видно колір квадрата; прозорі PNG/WebP показуються як є.

import Image from "next/image";

type ProductImageProps = {
  image: { url: string; alt: string } | null;
  /** sizes для next/image — залежить від місця на сторінці */
  sizes: string;
  /** Головне фото сторінки товару — завантажувати одразу (LCP) */
  priority?: boolean;
  /** Відступ фото від країв квадрата */
  inset?: "card" | "page";
};

export function ProductImage({ image, sizes, priority = false, inset = "card" }: ProductImageProps) {
  if (!image) return <span className="text-[13px] text-muted">Фото товару</span>;
  return (
    <div className={`absolute ${inset === "page" ? "inset-[10%]" : "inset-[12%]"}`}>
      <Image src={image.url} alt={image.alt} fill sizes={sizes} priority={priority} className="object-contain mix-blend-multiply" />
    </div>
  );
}
