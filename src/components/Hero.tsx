import Image from "next/image";
import Link from "next/link";

import type { NavTile } from "@/lib/queries/home";
import type { SiteView } from "@/lib/queries/site";

import { Icon, PawLogo, StarSolid } from "./Icon";
import { ScrollStrip } from "./ScrollStrip";
import { toneBg } from "./tones";

type HeroProps = { promos: SiteView["promos"]; heroImage: SiteView["heroImage"]; categories: NavTile[] };

// Класи — мобільні першими, від md — як на десктопі: на телефоні (< 768px) банер компактний
// (без фото-половини й плашки), акції — стрічкою, а плитки категорій переїжджають під «Хіти»
// (QuickCategories у page.tsx) — так перший товар ближче до першого екрана.
export function Hero({ promos, heroImage, categories }: HeroProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <div className="flex flex-wrap gap-6">
        {/* Головний банер: рожева половина + половина з фото (або лапками, поки фото нема) */}
        <section
          aria-label="Головний банер"
          className="flex min-w-0 flex-[3_1_560px] flex-wrap overflow-hidden rounded-3xl md:min-h-[420px] md:rounded-[28px]"
        >
          <div className="@container relative flex flex-[1_1_300px] flex-col justify-center gap-3 overflow-hidden bg-pink px-5 py-6 md:gap-5 md:px-10 md:py-12">
            <StarSolid size={34} className="absolute right-9 top-7 text-gold max-md:hidden" />
            {/* На телефоні замість зірки — велика світла лапка в куті */}
            <PawLogo size={140} className="absolute -bottom-9 -right-8 rotate-[18deg] text-pink-soft md:hidden" />
            <span className="self-start rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-navy max-md:hidden">
              Турбота · Якість · Довіра
            </span>
            {/* Від md кегль до 50px, але не ширший за половину банера: поруч з меню й «Акціями» (1280) вона
                ~226px, і найдовше слово «улюбленців» на 50px не влазило б (17cqw ≈ 38px) */}
            <h1 className="relative text-[30px] font-bold leading-[1.08] tracking-tight text-ink md:text-[min(50px,17cqw)] md:leading-[1.05]">
              Все для улюбленців — поруч з домом
            </h1>
            <p className="relative max-w-[400px] text-[15px] leading-normal text-ink-soft md:text-lg">
              <span className="max-md:hidden">Корми, смаколики, одяг і аксесуари. </span>
              Замовте онлайн і заберіть у найближчому з трьох магазинів.
            </p>
            <div className="relative flex flex-wrap gap-2 pt-1 md:gap-3 md:pt-0">
              <Link href="/dog" className="flex h-11 items-center rounded-full bg-navy px-[18px] text-[15px] font-semibold text-white hover:bg-navy/90 md:h-[50px] md:px-7 md:text-base">
                Для собак
              </Link>
              <Link href="/cat" className="flex h-11 items-center rounded-full bg-navy px-[18px] text-[15px] font-semibold text-white hover:bg-navy/90 md:h-[50px] md:px-7 md:text-base">
                Для котів
              </Link>
            </div>
          </div>
          {/* Права половина (від md): фото з «Налаштувань сайту», без нього — пудровий фон з лапками бренду */}
          <div className="relative min-h-[320px] flex-[1_1_300px] overflow-hidden bg-powder max-md:hidden">
            {heroImage ? (
              // Без priority: на телефоні половина схована, а lazy-фото в display:none браузер не вантажить
              <Image src={heroImage.url} alt={heroImage.alt} fill sizes="(min-width: 1360px) 520px, 50vw" className="object-cover" />
            ) : (
              <>
                <PawLogo size={150} className="absolute left-[12%] top-[10%] -rotate-[14deg] text-powder-soft" />
                <PawLogo size={110} className="absolute right-[8%] top-[38%] rotate-[16deg] text-lavender" />
                <PawLogo size={90} className="absolute bottom-[6%] left-[28%] rotate-[8deg] text-pink" />
              </>
            )}
          </div>
        </section>

        {promos.length > 0 && (
          <section aria-label="Акції тижня" className="flex flex-[1_1_260px] flex-col gap-5 rounded-[28px] bg-lavender px-7 py-8 max-md:hidden">
            <div className="flex flex-col gap-3">
              <h2 className="text-[28px] font-bold leading-tight text-navy">Акції тижня</h2>
              <p className="leading-normal text-ink-soft">Діють і на сайті, і в магазинах.</p>
            </div>
            <ul className="flex flex-col gap-2.5">
              {promos.map((p) => (
                <li key={p.label} className="flex items-center justify-between gap-2 rounded-[18px] bg-white px-4 py-3.5">
                  <span className="font-medium">{p.label}</span>
                  {p.badge && <PromoBadge badge={p.badge} accent={p.accent} />}
                </li>
              ))}
            </ul>
            {/* Сусідній блок розтягує картку: вміст — зверху, донизу притиснута лише кнопка */}
            <Link href={PROMOS_HREF} className="mt-auto flex h-[50px] items-center justify-center gap-2 rounded-full bg-navy font-semibold text-white hover:bg-navy/90">
              Усі акції
              <Icon name="arrow" size={16} strokeWidth={2} />
            </Link>
          </section>
        )}
      </div>

      {promos.length > 0 && <PromoStrip promos={promos} />}

      <QuickCategories categories={categories} className="max-md:hidden" />
    </div>
  );
}

const PROMOS_HREF = "/catalog?badge=promo";

function PromoBadge({ badge, accent }: { badge: string; accent: SiteView["promos"][number]["accent"] }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold text-white ${accent === "coral" ? "bg-coral" : "bg-navy"}`}
    >
      {badge}
    </span>
  );
}

// Акції на телефоні: стрічка карток, що гортається вбік (як чипи тварин — до правого краю екрана).
// Картки — посилання на всі акції: стрічку проходять і з клавіатури.
function PromoStrip({ promos }: { promos: SiteView["promos"] }) {
  return (
    <section aria-labelledby="promos-strip" className="flex flex-col gap-3 md:hidden">
      <div className="flex items-baseline justify-between">
        <h2 id="promos-strip" className="text-[22px] font-bold text-navy">
          Акції тижня
        </h2>
        {/* -m-3 p-3: зона натискання ~45×47 px, а текст на тому ж місці */}
        <Link href={PROMOS_HREF} className="-m-3 p-3 text-[15px] font-semibold text-navy underline underline-offset-3">
          Усі<span className="sr-only"> акції</span>
        </Link>
      </div>
      <ScrollStrip className="-mx-4 gap-2.5 px-4 sm:-mx-6 sm:px-6">
        {promos.map((p) => (
          <li key={p.label} className="shrink-0">
            {/* Ширина — за текстом (назва й бейдж в один рядок), не менше 210px */}
            <Link
              href={PROMOS_HREF}
              className="flex h-full min-w-[210px] items-center justify-between gap-3 whitespace-nowrap rounded-[18px] bg-lavender px-4 py-3.5 text-[15px] font-medium"
            >
              {p.label}
              {p.badge && <PromoBadge badge={p.badge} accent={p.accent} />}
            </Link>
          </li>
        ))}
      </ScrollStrip>
    </section>
  );
}

/** Плитки категорій: на десктопі — під банером, на телефоні — під «Хітами» (page.tsx) */
export function QuickCategories({ categories, className = "" }: { categories: NavTile[]; className?: string }) {
  if (categories.length === 0) return null;
  return (
    <ul className={`grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8 ${className}`}>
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
  );
}
