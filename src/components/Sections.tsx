import Link from "next/link";
import { benefits, brands, footerColumns, instagramUrl, stores } from "@/data/home";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { toneBg } from "./tones";

export function Benefits() {
  return (
    <section aria-label="Переваги" className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5 py-10">
      {benefits.map((b) => (
        <div key={b.title} className={`flex flex-col gap-3 rounded-[28px] p-8 ${toneBg[b.tone]}`}>
          <span className="flex size-[52px] items-center justify-center rounded-2xl bg-white text-navy">
            <Icon name={b.icon} size={26} strokeWidth={1.7} />
          </span>
          <h3 className="text-[22px] font-bold text-navy">{b.title}</h3>
          <p className="leading-normal text-ink-soft">{b.text}</p>
        </div>
      ))}
    </section>
  );
}

export function Stores() {
  return (
    <section id="stores" aria-labelledby="stores-title" className="scroll-mt-6 pb-10 pt-6">
      <h2 id="stores-title" className="mb-5 text-[32px] font-bold">
        Наші магазини в Запоріжжі
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
        {stores.map((s) => (
          <li key={s.id}>
            <article className="flex h-full flex-col gap-3 rounded-3xl border border-line bg-mist p-6">
              {/* TODO: карта або фото магазину */}
              <div className="stripes flex h-[140px] items-center justify-center rounded-2xl text-[13px] text-muted">
                Карта / фото магазину
              </div>
              <h3 className="text-xl font-bold text-navy">{s.address}</h3>
              <span className="text-[15px] text-ink-soft">{s.note}</span>
              <span className="text-[15px] text-ink-soft">{s.hours}</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Запоріжжя, ${s.address}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto flex h-11 items-center gap-2 self-start rounded-full bg-pink px-5 font-semibold text-navy hover:bg-pink/80"
              >
                <Icon name="route" size={18} />
                Прокласти маршрут
              </a>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Brands() {
  return (
    <section aria-labelledby="brands" className="pb-10 pt-6">
      <h2 id="brands" className="mb-5 text-[28px] font-bold">
        Бренди в наших магазинах
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {brands.map((b, i) => (
          <li key={`${b}-${i}`}>
            <Link href="#" className="flex h-[88px] items-center justify-center rounded-[20px] border border-line bg-mist text-base font-semibold text-ink-soft hover:border-navy hover:text-navy">
              {b}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Instagram() {
  return (
    <section aria-label="Instagram" className="mb-16 flex flex-wrap items-center justify-between gap-6 rounded-[32px] bg-lavender p-8 sm:p-12">
      <div className="flex flex-[1_1_360px] flex-col gap-2.5">
        <h2 className="text-3xl font-bold leading-tight text-navy sm:text-4xl">Новинки й акції — першими в Instagram</h2>
        <p className="text-[17px] text-ink-soft">Відгуки покупців, улюбленці магазину й поради з догляду.</p>
      </div>
      <a
        href={instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-[54px] items-center gap-2.5 rounded-full bg-navy px-7.5 font-semibold text-white hover:bg-navy/90"
      >
        <Icon name="instagram" size={20} />
        @my_pets_shop_zp
      </a>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-navy text-navy-text">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-4 pb-8 pt-14 sm:px-6">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8">
          <div className="flex flex-col gap-3.5">
            <Logo variant="footer" />
            <p className="text-[15px] leading-relaxed">Зоомагазин у Запоріжжі для собак, котів, папуг, гризунів і рибок.</p>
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
          <div className="flex flex-col gap-2.5 text-[15px]">
            <span className="mb-1 font-semibold text-white">Магазини</span>
            {stores.map((s) => (
              <span key={s.id}>{s.address}</span>
            ))}
            <span className="text-sm text-[#8fa0c4]">Пн–Пт 10–19 · Сб–Нд 10–17:30</span>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-navy-line pt-6 text-sm text-[#a9b6d0]">
          <span>© {new Date().getFullYear()} My Pets Shop</span>
          <span>Політика конфіденційності · Умови використання</span>
        </div>
      </div>
    </footer>
  );
}
