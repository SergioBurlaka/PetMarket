import Image from "next/image";
import Link from "next/link";

import { benefits, footerColumns } from "@/config/home";
import { toneAt } from "@/lib/homeView";
import type { BrandView } from "@/lib/queries/home";
import { sellerLine } from "@/lib/pages";
import type { SiteView, StoreView } from "@/lib/queries/site";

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

/** Картки магазинів; title — заголовок блоку (на головній — за замовчуванням, на /delivery і /about — свій) */
export function Stores({ stores, title = "Наші магазини в Запоріжжі" }: { stores: StoreView[]; title?: string }) {
  if (stores.length === 0) return null;
  return (
    <section id="stores" aria-labelledby="stores-title" className="scroll-mt-6 pb-10 pt-6">
      <h2 id="stores-title" className="mb-5 text-[32px] font-bold">
        {title}
      </h2>
      {/* Картки в ряду однакової висоти (stretch у grid + h-full), кнопка притиснута донизу (mt-auto) */}
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
        {stores.map((s, i) => (
          <li key={s.id}>
            <article className="flex h-full flex-col gap-3 rounded-3xl border border-line bg-mist p-6">
              {s.photo ? (
                <div className="relative h-[140px] overflow-hidden rounded-2xl">
                  <Image src={s.photo.url} alt={s.photo.alt} fill sizes="(min-width: 1024px) 420px, 100vw" className="object-cover" />
                </div>
              ) : (
                // Без фото — мітка в кольорі за ротацією (рожевий → бузковий → пудровий)
                <span className={`flex size-12 items-center justify-center rounded-2xl text-navy ${toneBg[toneAt(i)]}`}>
                  <Icon name="pin" size={24} />
                </span>
              )}
              <h3 className="text-xl font-bold text-navy">{s.address}</h3>
              {s.note && <span className="text-[15px] text-ink-soft">{s.note}</span>}
              {s.hours && <span className="text-[15px] text-ink-soft">{s.hours}</span>}
              <a
                href={s.routeUrl}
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

export function Brands({ brands }: { brands: BrandView[] }) {
  if (brands.length === 0) return null;
  return (
    <section aria-labelledby="brands" className="pb-10 pt-6">
      <h2 id="brands" className="mb-5 text-[28px] font-bold">
        Бренди в наших магазинах
      </h2>
      {/* Не grid, а flex по центру: неповний ряд (≤ 6 брендів на десктопі) не лишає порожнечі праворуч.
          Ширина плитки — як колонка сітки: 2 → 3 → 6 у ряд з проміжком 12px */}
      <ul className="flex flex-wrap justify-center gap-3">
        {brands.map((b) => (
          <li
            key={b.id}
            className="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3.75rem)/6)]"
          >
            <Link
              href={b.href}
              className="flex h-[88px] items-center justify-center rounded-[20px] border border-line bg-mist px-4 text-base font-semibold text-ink-soft hover:border-navy hover:text-navy"
            >
              {b.logo ? (
                <Image src={b.logo.url} alt={b.logo.alt} width={b.logo.width} height={b.logo.height} className="max-h-14 w-auto object-contain" />
              ) : (
                b.name
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Instagram({ instagram }: { instagram: SiteView["instagram"] }) {
  if (!instagram) return null;
  return (
    <section aria-label="Instagram" className="mb-16 flex flex-wrap items-center justify-between gap-6 rounded-[32px] bg-lavender p-8 sm:p-12">
      <div className="flex flex-[1_1_360px] flex-col gap-2.5">
        <h2 className="text-3xl font-bold leading-tight text-navy sm:text-4xl">Новинки й акції — першими в Instagram</h2>
        <p className="text-[17px] text-ink-soft">Відгуки покупців, улюбленці магазину й поради з догляду.</p>
      </div>
      <a
        href={instagram.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-[54px] items-center gap-2.5 rounded-full bg-navy px-7.5 font-semibold text-white hover:bg-navy/90"
      >
        <Icon name="instagram" size={20} />
        {instagram.handle}
      </a>
    </section>
  );
}

type FooterProps = { phone: SiteView["phone"]; seller: SiteView["seller"]; stores: StoreView[]; storesHours: string | null };

export function Footer({ phone, seller, stores, storesHours }: FooterProps) {
  // «ФОП …, РНОКПП …» — лише коли найменування заповнене в налаштуваннях сайту
  const sellerText = sellerLine(seller);
  return (
    <footer className="bg-navy text-navy-text">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-4 pb-8 pt-14 sm:px-6">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8">
          <div className="flex flex-col gap-3.5">
            <Logo variant="footer" />
            <p className="text-[15px] leading-relaxed">Зоомагазин у Запоріжжі для собак, котів, папуг, гризунів і рибок.</p>
            {phone && (
              <a href={phone.href} className="text-lg font-semibold text-pink">
                {phone.label}
              </a>
            )}
          </div>
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2.5 text-[15px]">
              <span className="mb-1 font-semibold text-white">{col.title}</span>
              {col.links.map((l) => (
                <Link key={l.label} href={l.href} className="hover:text-white">
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}
          {stores.length > 0 && (
            <div className="flex flex-col gap-2.5 text-[15px]">
              <span className="mb-1 font-semibold text-white">Магазини</span>
              {stores.map((s) => (
                <span key={s.id}>{s.address}</span>
              ))}
              {storesHours && <span className="text-sm text-navy-muted">{storesHours}</span>}
            </div>
          )}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-navy-line pt-6 text-sm text-navy-faint">
          <span>
            © {new Date().getFullYear()} My Pets Shop{sellerText && ` · ${sellerText}`}
          </span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            <Link href="/privacy" className="hover:text-white">
              Політика конфіденційності
            </Link>
            <Link href="/terms" className="hover:text-white">
              Публічна оферта
            </Link>
            {/* Адмінка — окремий root layout Payload (Next відкриє її повним переходом); префетч зайвий */}
            <Link href="/admin" prefetch={false} rel="nofollow" className="hover:text-white">
              Вхід для персоналу
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
