// «Нічого не знайшли» в пошуку (макет #artboard-Search, фрагменти 2 і 3): поради й «Перейти в каталог»,
// рожева плашка з телефоном (лише якщо телефон задано), плитки категорій.
// Лише для нуля товарів без фільтрів — з фільтрами лишається звичайний порожній стан каталогу.

import Link from "next/link";

import type { NavTile } from "@/lib/queries/home";
import type { SiteView } from "@/lib/queries/site";

import { Icon } from "../Icon";
import { CategoryTiles } from "./Subnav";

type SearchNoResultsProps = {
  /** Запит, уже обрізаний для показу (queryTitle) */
  query: string;
  phone: SiteView["phone"];
  categories: NavTile[];
};

export function SearchNoResults({ query, phone, categories }: SearchNoResultsProps) {
  return (
    <>
      <div className="flex flex-wrap items-stretch gap-4 sm:gap-6">
        <section
          aria-live="polite"
          className="flex flex-[2_1_520px] flex-col gap-3 rounded-[22px] border border-line bg-mist px-5 py-6 sm:flex-row sm:gap-7 sm:rounded-[28px] sm:px-10 sm:py-9"
        >
          <span className="flex size-16 shrink-0 items-center justify-center rounded-[20px] bg-lavender text-navy sm:size-[88px] sm:rounded-[26px]">
            <Icon name="search" size={40} strokeWidth={1.6} />
          </span>
          <div className="flex min-w-0 flex-col gap-3.5">
            <h2 className="text-[19px] font-bold leading-tight [overflow-wrap:anywhere] sm:text-2xl">
              За запитом «{query}» нічого не знайшли
            </h2>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] leading-normal text-ink-soft sm:gap-1.5 sm:text-base">
              <li>Перевірте написання.</li>
              <li>Спробуйте коротше слово — наприклад, «корм» замість «кормів для котів».</li>
              <li>Пошукайте за брендом або артикулом з чека.</li>
            </ul>
            <Link
              href="/catalog"
              className="mt-1 flex h-12 items-center justify-center gap-2 rounded-full bg-navy px-6 font-semibold text-white hover:bg-navy/90 sm:self-start"
            >
              Перейти в каталог
              <Icon name="arrow" size={16} strokeWidth={2} />
            </Link>
          </div>
        </section>

        {phone && (
          <aside
            aria-label="Допомога"
            // Сусідня секція розтягує плашку: текст і кнопка — зверху, вільне місце лишається знизу
            // (не justify-between і не mt-auto — інакше між текстом і кнопкою порожнеча)
            className="flex flex-[1_1_300px] flex-col gap-4 rounded-[22px] bg-pink p-5 sm:rounded-[28px] sm:p-8"
          >
            <div className="flex flex-col gap-2">
              <h2 className="text-[17px] font-bold text-navy sm:text-xl">Не знайшли потрібне?</h2>
              <p className="text-[15px] leading-normal text-ink-soft sm:text-base">Підкажемо аналог або привеземо під замовлення.</p>
            </div>
            <a
              href={phone.href}
              className="flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-navy px-5 font-semibold text-white hover:bg-navy/90 sm:self-start"
            >
              <Icon name="phone" size={18} />
              {phone.label}
            </a>
          </aside>
        )}
      </div>

      {categories.length > 0 && (
        <>
          <h2 id="search-categories" className="pb-4 pt-8 text-lg font-bold sm:pt-10 sm:text-2xl">
            Або перегляньте категорії
          </h2>
          <CategoryTiles items={categories} compact labelledBy="search-categories" />
        </>
      )}
    </>
  );
}
