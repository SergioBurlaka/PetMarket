"use client";

// Вкладки «Опис / Склад / Доставка і оплата» (шаблон WAI-ARIA Tabs, ←/→, Home/End).
// Усі панелі є в HTML з сервера (неактивні — hidden), тож опис бачать пошуковики й без JS.

import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";

export type ProductTab = { id: string; label: string; content: ReactNode };

export function ProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const baseId = useId();
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // Перемкнули з клавіатури — після рендеру докрутити ряд до активної вкладки
  const scrollToActive = useRef(false);

  // Після рендеру, а не одразу в focusTab: активна вкладка жирна й ширша на кілька px —
  // прокрутка до перемальовки не довела б ряд до її правого краю
  useLayoutEffect(() => {
    if (!scrollToActive.current) return;
    scrollToActive.current = false;
    // На вузькому екрані ряд прокручується: вкладка, обрізана краєм, має з'явитися цілком.
    // block: "nearest" — сторінка вертикально не стрибає
    buttons.current[active]?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [active]);

  const focusTab = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    scrollToActive.current = true;
    setActive(next);
    buttons.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    focusTab(keys[e.key]);
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Сіра лінія — внутрішня тінь, а не border + -mb-px у вкладок: з overflow-x-auto (він робить і overflow-y: auto)
          вкладка, що заходить на рамку, давала 1 px вертикального переповнення й скролбар під Windows.
          Тінь малюється під вкладками — 3 px підкреслення активної перекривають її, як і раніше */}
      <div
        role="tablist"
        aria-label="Про товар"
        onKeyDown={onKeyDown}
        className="flex gap-2 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-line)]"
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${tab.id}`}
            aria-selected={i === active}
            aria-controls={`${baseId}-panel-${tab.id}`}
            // Фокус у списку вкладок — лише на активній; між ними — стрілками
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={`h-12 shrink-0 whitespace-nowrap border-b-[3px] px-4.5 text-base transition ${
              i === active ? "border-navy font-bold text-navy" : "border-transparent font-medium text-muted hover:text-navy"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={i !== active}
          tabIndex={0}
          className="max-w-[720px] text-base leading-[1.65] text-ink-soft"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
