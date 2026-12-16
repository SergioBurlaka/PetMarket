import Link from "next/link";

import type { NavTile } from "@/lib/queries/home";

import { Icon } from "./Icon";
import { toneBg } from "./tones";

// Тварини на мобільному (< 768px): один ряд чипів, що гортається вбік, замість сітки CategorySidebar —
// так перший товар головної ближче до першого екрана. «Акції» й «Новинки» тут не дублюються:
// акції — стрічкою нижче, новинки — в каталозі.
// -mx-4 px-4 (від sm — 6, як відступ main): ряд доходить до правого краю екрана, наступний чип
// «підглядає» — видно, що ряд гортається. py-1: кільце фокусу не обрізається (overflow-x-auto
// обрізає й по вертикалі).
export function AnimalChips({ animals }: { animals: NavTile[] }) {
  if (animals.length === 0) return null;

  return (
    <nav aria-label="Тварини" className="-mx-4 sm:-mx-6 md:hidden">
      <ul className="scrollbar-none flex gap-2 overflow-x-auto px-4 py-1 sm:px-6">
        {animals.map((a) => (
          <li key={a.id} className="shrink-0">
            <Link
              href={a.href}
              className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-4 text-[15px] font-semibold text-navy ${toneBg[a.tone]}`}
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-white">
                <Icon name={a.icon} size={18} />
              </span>
              {a.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
