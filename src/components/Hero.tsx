import Link from "next/link";

import type { NavTile } from "@/lib/queries/home";
import type { SiteView } from "@/lib/queries/site";

import { Icon, StarSolid } from "./Icon";
import { toneBg } from "./tones";

type HeroProps = { promos: SiteView["promos"]; categories: NavTile[] };

export function Hero({ promos, categories }: HeroProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <div className="flex flex-wrap gap-6">
        {/* Головний банер: рожева половина + смугаста половина під фото */}
        <section aria-label="Головний банер" className="flex min-h-[420px] min-w-0 flex-[3_1_560px] flex-wrap overflow-hidden rounded-[28px]">
          <div className="relative flex flex-[1_1_300px] flex-col justify-center gap-5 bg-pink px-8 py-12 sm:px-10">
            <StarSolid size={34} className="absolute right-9 top-7 text-gold" />
            <span className="self-start rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-navy">
              Турбота · Якість · Довіра
            </span>
            <h1 className="text-[40px] font-bold leading-[1.05] tracking-tight text-ink sm:text-[50px]">
              Все для улюбленців — поруч з домом
            </h1>
            <p className="max-w-[400px] text-lg leading-normal text-ink-soft">
              Корми, смаколики, одяг і аксесуари. Замовте онлайн і заберіть у найближчому з трьох магазинів.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/dog" className="flex h-[50px] items-center rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
                Для собак
              </Link>
              <Link href="/cat" className="flex h-[50px] items-center rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
                Для котів
              </Link>
            </div>
          </div>
          <div className="stripes flex min-h-[320px] flex-[1_1_300px] items-center justify-center p-8">
            {/* Фото тварин з магазину — коли власники нададуть (за згодою власників тварин) */}
            <div className="flex aspect-square w-full max-w-[360px] flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed border-powder-dash bg-white/55 p-6 text-center text-navy">
              <Icon name="image" size={40} strokeWidth={1.6} />
              <span className="text-[15px] font-semibold">Фото: тварини покупців або з магазину</span>
              <span className="text-[13px] text-muted">з Instagram @my_pets_shop_zp</span>
            </div>
          </div>
        </section>

        {promos.length > 0 && (
          <section aria-label="Акції тижня" className="flex flex-[1_1_260px] flex-col gap-5 rounded-[28px] bg-lavender px-7 py-8">
            <div className="flex flex-col gap-3">
              <h2 className="text-[28px] font-bold leading-tight text-navy">Акції тижня</h2>
              <p className="leading-normal text-ink-soft">Діють і на сайті, і в магазинах.</p>
            </div>
            <ul className="flex flex-col gap-2.5">
              {promos.map((p) => (
                <li key={p.label} className="flex items-center justify-between gap-2 rounded-[18px] bg-white px-4 py-3.5">
                  <span className="font-medium">{p.label}</span>
                  {p.badge && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold text-white ${
                        p.accent === "coral" ? "bg-coral" : "bg-navy"
                      }`}
                    >
                      {p.badge}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {/* Сусідній блок розтягує картку: вміст — зверху, донизу притиснута лише кнопка */}
            <Link href="/catalog?badge=promo" className="mt-auto flex h-[50px] items-center justify-center gap-2 rounded-full bg-navy font-semibold text-white hover:bg-navy/90">
              Усі акції
              <Icon name="arrow" size={16} strokeWidth={2} />
            </Link>
          </section>
        )}
      </div>

      {categories.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={c.href}
                className={`flex h-full flex-col items-center gap-2.5 rounded-[22px] px-2.5 py-4.5 text-center text-navy transition hover:-translate-y-0.5 ${toneBg[c.tone]}`}
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-white">
                  <Icon name={c.icon} size={26} strokeWidth={1.7} />
                </span>
                <span className="text-sm font-semibold leading-tight">{c.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
