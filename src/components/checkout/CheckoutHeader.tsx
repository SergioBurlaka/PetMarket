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
export function CheckoutHeader({ back, phone }: CheckoutHeaderProps) {
  return (
    <div data-compact-header className="flex items-center justify-between border-b border-line py-2.5 pl-2 pr-3 md:hidden">
      <Link href={back.href} className="flex h-11 items-center gap-1 rounded-full pl-2 pr-3 text-[15px] font-semibold text-navy">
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
          className="flex size-11 items-center justify-center rounded-full bg-lavender text-navy hover:bg-lavender-line"
        >
          <Icon name="phone" size={20} />
        </a>
      ) : (
        // Без телефону в налаштуваннях — порожнє місце тієї ж ширини: логотип лишається по центру
        <span className="size-11" aria-hidden="true" />
      )}
    </div>
  );
}
