import Link from "next/link";
import { benefits, brands, footerColumns } from "@/data/home";
import { Icon } from "./Icon";
import { toneBg } from "./tones";

export function Benefits() {
  return (
    <section aria-label="Переваги" className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5 py-10">
      {benefits.map((b) => (
        <div key={b.title} className={`flex flex-col gap-3 rounded-[28px] p-8 ${toneBg[b.tone]}`}>
          <span className="flex size-[52px] items-center justify-center rounded-2xl bg-white text-navy">
            <Icon name={b.icon} size={26} strokeWidth={1.7} />
          </span>
          <h3 className="text-[22px] font-semibold text-navy">{b.title}</h3>
          <p className="leading-normal text-ink-soft">{b.text}</p>
        </div>
      ))}
    </section>
  );
}

export function Brands() {
  return (
    <section aria-labelledby="brands" className="pb-10 pt-6">
      <h2 id="brands" className="mb-5 text-[28px] font-semibold">
        Популярні бренди
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {brands.map((b) => (
          <li key={b}>
            <Link href="#" className="flex h-[88px] items-center justify-center rounded-[20px] border border-line bg-mist text-[15px] font-semibold text-subtle hover:border-navy hover:text-navy">
              {b}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Newsletter() {
  return (
    <section aria-label="Розсилка" className="mb-16 flex flex-wrap items-center justify-between gap-6 rounded-[32px] bg-lavender p-8 sm:p-12">
      <div className="flex flex-[1_1_360px] flex-col gap-2.5">
        <h2 className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">−[X]% на перше замовлення</h2>
        <p className="text-[17px] text-ink-soft">Підпишіться на розсилку: акції, новинки та поради з догляду раз на тиждень.</p>
      </div>
      <form className="flex flex-[1_1_380px] flex-wrap gap-2.5">
        <label htmlFor="email" className="sr-only">
          Ваш email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="olena@gmail.com"
          className="h-[54px] min-w-0 flex-[1_1_220px] rounded-full border border-lavender-line bg-white px-5.5 outline-none focus:border-navy"
        />
        <button type="submit" className="h-[54px] rounded-full bg-navy px-7.5 font-semibold text-white hover:bg-navy/90">
          Підписатися
        </button>
      </form>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-navy text-navy-text">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-4 pb-8 pt-14 sm:px-6">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8">
          <div className="flex flex-col gap-3.5">
            <span className="text-[26px] font-bold text-white">PetMarket</span>
            <p className="text-[15px] leading-relaxed">Зоомагазин для собак, котів, птахів, гризунів і риб.</p>
            <a href="tel:" className="text-lg font-semibold text-pink">
              [телефон]
            </a>
          </div>
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2.5 text-[15px]">
              <span className="mb-1 font-semibold text-white">{col.title}</span>
              {col.links.map((l) => (
                <Link key={l} href="#" className="hover:text-white">
                  {l}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-navy-line pt-6 text-sm text-[#a9b6d0]">
          <span>© {new Date().getFullYear()} PetMarket</span>
          <span>Політика конфіденційності · Умови використання</span>
        </div>
      </div>
    </footer>
  );
}
