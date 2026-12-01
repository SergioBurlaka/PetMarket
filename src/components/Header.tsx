import Link from "next/link";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

const utilityLinks = [
  { label: "Наші магазини", href: "#stores" },
  { label: "Доставка і оплата", href: "#" },
  { label: "Про нас", href: "#" },
];

export function Header() {
  return (
    <>
      <div className="bg-powder-strong px-4 py-2.5 text-center text-sm font-medium text-navy">
        Самовивіз з 3 магазинів у Запоріжжі · Доставка Новою Поштою по всій Україні
      </div>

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
            {/* TODO: реальний номер у href="tel:+380..." */}
            <a href="tel:" className="font-bold text-navy">
              [телефон]
            </a>
          </div>
        </div>

        <header className="flex flex-wrap items-center gap-5 py-5">
          <Link href="/" aria-label="My Pets Shop — на головну">
            <Logo />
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
              placeholder="Корм на вагу для котів"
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
