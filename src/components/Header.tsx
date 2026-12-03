import Link from "next/link";

import type { SiteView } from "@/lib/queries/site";

import { CartButton } from "./CartButton";
import { HeaderSearch } from "./HeaderSearch";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

const utilityLinks = [
  { label: "Наші магазини", href: "/#stores" },
  { label: "Доставка і оплата", href: "/delivery" },
  { label: "Про нас", href: "/about" },
];

type HeaderProps = Pick<SiteView, "topBarText" | "phone">;

export function Header({ topBarText, phone }: HeaderProps) {
  return (
    <>
      {topBarText && (
        <div className="bg-powder-strong px-4 py-2.5 text-center text-sm font-medium text-navy">{topBarText}</div>
      )}

      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="hidden flex-wrap items-center justify-between gap-3 border-b border-line py-3 text-sm text-muted md:flex">
          <nav aria-label="Службове меню" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="flex items-center gap-1.5 font-semibold text-navy">
              <Icon name="pin" size={16} />
              Запоріжжя
            </span>
            {utilityLinks.map((l) => (
              <Link key={l.label} href={l.href} className="hover:text-coral">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <span>Щодня з 10:00</span>
            {phone && (
              <a href={phone.href} className="font-bold text-navy">
                {phone.label}
              </a>
            )}
          </div>
        </div>

        {/* < 1024px — два ряди (сітка на 3 колонки): логотип (2 колонки) і кнопки зверху; знизу «Каталог»
            у першій колонці (< 640px — лише іконка 48px, від sm — з текстом) і пошук на решту ширини.
            Від lg — один ряд (flex), порядок задають order-* */}
        <header className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:gap-y-4 sm:py-5 lg:flex lg:gap-5">
          <Link href="/" aria-label="My Pets Shop — на головну" className="order-1 col-span-2 justify-self-start">
            <Logo />
          </Link>

          <Link
            href="/catalog"
            className="order-3 flex size-12 items-center justify-center gap-2.5 rounded-full bg-navy font-semibold text-white transition hover:bg-navy/90 sm:w-auto sm:px-6 lg:order-2"
          >
            <Icon name="grid" size={18} strokeWidth={2} />
            <span className="sr-only sm:not-sr-only">Каталог</span>
          </Link>

          <div className="order-4 col-span-2 min-w-0 lg:order-3 lg:flex-1">
            <HeaderSearch />
          </div>

          <div className="order-2 flex items-center gap-1 justify-self-end sm:gap-1.5 lg:order-4">
            <Link href="/favorites" aria-label="Обране" className="flex size-11 items-center justify-center rounded-full text-navy hover:bg-mist-strong sm:size-12">
              <Icon name="heart" size={22} />
            </Link>
            <CartButton />
          </div>
        </header>
      </div>
    </>
  );
}
