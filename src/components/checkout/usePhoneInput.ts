"use client";

import { useLayoutEffect, useRef, type ChangeEvent } from "react";

import { formatPhoneInput, phoneCaretAfterFormat } from "@/lib/phone";

/**
 * onChange для поля телефону з маскою: форматує значення і повертає курсор туди, де людина
 * правила. Без цього React, записавши відформатоване значення, ставить курсор у кінець —
 * правка цифри посередині номера «стрибала» б. Курсор ставиться в useLayoutEffect, тобто
 * до відмальовки, тож мерехтіння нема.
 */
export function usePhoneInput(onValue: (phone: string) => void) {
  const pending = useRef<{ input: HTMLInputElement; caret: number } | null>(null);

  // Без залежностей: onValue оновлює стан форми новим об'єктом, тож рендер є після кожної правки,
  // навіть коли маска повернула те саме значення (React однаково перезаписав поле)
  useLayoutEffect(() => {
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    if (document.activeElement === next.input) next.input.setSelectionRange(next.caret, next.caret);
  });

  return (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const raw = input.value;
    pending.current = { input, caret: phoneCaretAfterFormat(raw, input.selectionStart ?? raw.length) };
    onValue(formatPhoneInput(raw));
  };
}
