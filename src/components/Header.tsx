import Link from "next/link";
import { Icon, PawLogo } from "./Icon";

const utilityLinks = ["Магазини", "Доставка і оплата", "Дисконтна програма", "Про нас"];

export function Header() {
  return (
    <>
      <div className="bg-powder-strong px-4 py-2.5 text-center text-sm font-medium text-navy">
        Безкоштовна доставка від [сума] ₴ · Замовте до [час] — отримайте сьогодні
      </div>

      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="hidden flex-wrap items-center justify-between gap-3 border-b border-line py-3 text-sm text-muted md:flex">
          <nav aria-label="Службове меню" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="#" className="flex items-center gap-1.5 hover:text-coral">
              <Icon name="pin" size={16} />
              Обрати місто
            </Link>
            {utilityLinks.map((l) => (
              <Link key={l} href="#" className="hover:text-coral">
                {l}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-5">
            <a href="tel:" className="font-semibold text-navy">
              [телефон]
            </a>
            <div className="flex gap-1 rounded-full bg-mist-strong p-[3px]">
              <span className="rounded-full bg-white px-3 py-1 font-semibold text-navy">Укр</span>
              <button type="button" className="rounded-full px-3 py-1 text-muted hover:text-navy">
                Eng
              </button>
            </div>
          </div>
        </div>

        <header className="flex flex-wrap items-center gap-5 py-5">
          <Link href="/" aria-label="PetMarket — на головну" className="flex items-center gap-2.5 text-navy">
            <span className="flex size-11 items-center justify-center rounded-[14px] bg-pink">
              <PawLogo />
            </span>
            <span className="text-[28px] font-bold tracking-tight">PetMarket</span>
          </Link>

          <button
            type="button"
            className="flex h-12 items-center gap-2.5 rounded-full bg-navy px-6 font-semibold text-white transition hover:bg-navy/90"
          >
            <Icon name="grid" size={18} strokeWidth={2} />
            Каталог
          </button>

          <form
            role="search"
            action="/search"
            className="flex h-12 min-w-0 flex-[1_1_320px] items-center gap-2.5 rounded-full border border-lavender bg-mist-strong pl-5 pr-2 focus-within:border-navy"
          >
            <label htmlFor="q" className="sr-only">
              Пошук товарів
            </label>
            <Icon name="search" size={18} strokeWidth={2} className="text-muted" />
            <input
              id="q"
              name="q"
              type="search"
              placeholder="Корм для кошенят"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle"
            />
            <button type="submit" className="h-9 rounded-full bg-pink px-4 text-sm font-semibold text-navy hover:bg-pink/80">
              Знайти
            </button>
          </form>

          <div className="flex items-center gap-1.5">
            <Link href="#" aria-label="Обране" className="flex size-12 items-center justify-center rounded-full text-navy hover:bg-mist-strong">
              <Icon name="heart" size={22} />
            </Link>
            <Link href="#" aria-label="Особистий кабінет" className="flex size-12 items-center justify-center rounded-full text-navy hover:bg-mist-strong">
              <Icon name="user" size={22} />
            </Link>
            <Link
              href="#"
              aria-label="Кошик, 2 товари"
              className="flex h-12 items-center gap-2.5 rounded-full bg-lavender pl-3.5 pr-5 font-semibold text-navy hover:bg-lavender-line"
            >
              <span className="relative flex">
                <Icon name="bag" size={22} />
                <span className="absolute -right-2 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral text-[11px] text-white">
                  2
                </span>
              </span>
              <span>[сума] ₴</span>
            </Link>
          </div>
        </header>
      </div>
    </>
  );
}
