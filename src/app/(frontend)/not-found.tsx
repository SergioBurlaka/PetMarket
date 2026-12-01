import Link from "next/link";

import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col items-center gap-5 px-4 py-24 text-center sm:px-6">
      <span className="flex size-24 items-center justify-center rounded-[28px] bg-lavender text-navy">
        <Icon name="search" size={44} strokeWidth={1.6} />
      </span>
      <h1 className="text-[32px] font-bold sm:text-[40px]">Сторінку не знайдено</h1>
      <p className="max-w-[460px] leading-normal text-ink-soft">Можливо, посилання застаріло або сторінку перенесли. Загляньте в каталог.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/catalog" className="flex h-[50px] items-center rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
          До каталогу
        </Link>
        <Link href="/" className="flex h-[50px] items-center rounded-full bg-pink px-7 font-semibold text-navy hover:bg-pink/80">
          На головну
        </Link>
      </div>
    </main>
  );
}
