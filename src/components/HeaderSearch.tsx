"use client";

// Пошук у шапці: звичайна GET-форма на /search (працює й без JS). На /search поле показує
// поточний запит; «×» очищає поле. Порожній запит (чи самі пробіли) не відправляється.

import { usePathname, useSearchParams } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";

import { QUERY_MAX } from "@/lib/catalog/search";

import { Icon } from "./Icon";

/**
 * Без Suspense навмисно: layout динамічний (`connection()`), тож useSearchParams рендериться
 * на сервері вже з запитом — поле показує його одразу, навіть без JS. Із Suspense сервер
 * віддав би спершу порожню заглушку.
 */
export function HeaderSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = pathname === "/search" ? (params.get("q") ?? "") : "";
  // key — новий запит з адреси (інший пошук, «назад») перезаписує те, що набрано в полі
  return <SearchForm key={query} initialQuery={query} />;
}

function SearchForm({ initialQuery }: { initialQuery: string }) {
  const [value, setValue] = useState(initialQuery);
  const input = useRef<HTMLInputElement>(null);

  const onSubmit = (e: FormEvent) => {
    // required не ловить самі пробіли
    if (!value.trim()) {
      e.preventDefault();
      setValue("");
      input.current?.focus();
    }
  };

  const clear = () => {
    setValue("");
    input.current?.focus();
  };

  return (
    <form
      role="search"
      action="/search"
      onSubmit={onSubmit}
      // Кільце фокусу — одне, на всій формі (поле, «×» чи «Знайти»): власні кільця елементів сховані
      className="flex h-12 min-w-0 items-center gap-1 rounded-full border border-lavender bg-mist-strong pl-4 pr-0.5 focus-within:border-navy has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy sm:gap-2.5 sm:pl-5 sm:pr-2 [&_:focus-visible]:outline-none"
    >
      <label htmlFor="q" className="sr-only">
        Пошук товарів
      </label>
      <Icon name="search" size={18} strokeWidth={2} className="hidden shrink-0 text-muted sm:block" />
      <input
        ref={input}
        id="q"
        name="q"
        type="search"
        required
        maxLength={QUERY_MAX}
        enterKeyHint="search"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Корм на вагу для котів"
        // Своя кнопка «×» замість вбудованої у type="search"
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          onClick={clear}
          aria-label="Очистити запит"
          // Ціль дотику 44px на всіх ширинах; від sm видно кружок 32px, як на макеті
          className="group flex size-11 shrink-0 items-center justify-center rounded-full text-muted sm:-mx-1.5"
        >
          <span className="flex size-8 items-center justify-center rounded-full sm:bg-lavender sm:group-hover:bg-lavender-line">
            <Icon name="close" size={14} strokeWidth={2.4} />
          </span>
        </button>
      )}
      {/* Ціль дотику 44px на всіх ширинах: < 640px — кругла лупа 44px; від sm — «пігулка» 36px, як на макеті */}
      <button
        type="submit"
        aria-label="Знайти"
        className="group flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-navy max-sm:bg-pink max-sm:hover:bg-pink/80 sm:w-auto"
      >
        <Icon name="search" size={18} strokeWidth={2} className="sm:hidden" />
        <span className="hidden h-9 items-center rounded-full bg-pink px-4 group-hover:bg-pink/80 sm:flex" aria-hidden="true">
          Знайти
        </span>
      </button>
    </form>
  );
}
