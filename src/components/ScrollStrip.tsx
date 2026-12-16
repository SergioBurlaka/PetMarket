"use client";

// Горизонтальна стрічка на мобільному (чипи тварин, акції, вкладки «Хітів»), що гортається вбік.
// Браузер при фокусі з клавіатури не прокручує стрічку, якщо елемент уже видно хоч частково, —
// тож Tab міг лишити картку з кільцем фокусу наполовину за краєм. Прокручуємо самі до найближчого краю;
// scroll-px-4 / sm:scroll-px-6 (як відступ сторінки) лишають місце для кільця.

import type { FocusEvent, ReactNode } from "react";

type ScrollStripProps = {
  as?: "ul" | "div";
  className?: string;
  children: ReactNode;
  role?: string;
  "aria-label"?: string;
};

const STRIP_CLASS = "scrollbar-none flex overflow-x-auto py-1 scroll-px-4 sm:scroll-px-6";

function revealFocused(event: FocusEvent<HTMLElement>) {
  if (!(event.target instanceof HTMLElement)) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // block: "nearest" — сторінку по вертикалі не смикаємо, якщо стрічку й так видно
  event.target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
}

export function ScrollStrip({ as: Tag = "ul", className = "", children, ...rest }: ScrollStripProps) {
  return (
    <Tag {...rest} onFocus={revealFocused} className={`${STRIP_CLASS} ${className}`}>
      {children}
    </Tag>
  );
}
