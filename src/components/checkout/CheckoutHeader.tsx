import Link from "next/link";

import type { SiteView } from "@/lib/queries/site";

import { Icon, PawLogo } from "../Icon";

type CheckoutHeaderProps = {
  /** «← Кошик» на /checkout, «← На головну» на /checkout/thanks */
  back: { href: string; label: string };
  phone: SiteView["phone"];
};

// Спрощена шапка оформлення на телефоні (< 768px): лише повернення, логотип і дзвінок — щоб форма
// починалась у першому екрані. data-compact-header ховає звичайну шапку з верхньою смугою
// (правило в globals.css); смужка персоналу й підвал лишаються. Від md — звичайна шапка.
// <header> — орієнтир шапки для читачів екрана (звичайна в цей час display:none).
// Сітка 1fr · auto · 1fr: логотип посередині екрана, хоч би якої ширини було посилання ліворуч.
export function CheckoutHeader({ back, phone }: CheckoutHeaderProps) {
  return (
    <header
      data-compact-header
      className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-line px-2 py-2.5 md:hidden"
    >
      {/* nowrap і вузькі відступи: «На головну» на 360px вміщується в один рядок */}
      <Link
        href={back.href}
        className="flex h-11 items-center gap-0.5 justify-self-start whitespace-nowrap rounded-full pl-1 pr-2 text-[15px] font-semibold text-navy"
      >
        <Icon name="chevron" size={20} strokeWidth={2} className="rotate-180" />
        {back.label}
      </Link>
      <Link href="/" aria-label="My Pets Shop — на головну" className="flex items-center gap-1.5 rounded-xl">
        <span className="flex size-8 items-center justify-center rounded-[10px] bg-pink text-navy">
          <PawLogo size={18} />
        </span>
        <span className="text-base font-extrabold text-navy">MY PETS</span>
      </Link>
      {phone ? (
        <a
          href={phone.href}
          aria-label="Зателефонувати в магазин"
          className="flex size-11 items-center justify-center justify-self-end rounded-full bg-lavender text-navy hover:bg-lavender-line"
        >
          <Icon name="phone" size={20} />
        </a>
      ) : (
        // Без телефону в налаштуваннях третя колонка порожня — сітка все одно тримає логотип по центру
        <span aria-hidden="true" />
      )}
    </header>
  );
}
