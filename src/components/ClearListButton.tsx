"use client";

// «Очистити» список (кошик, обране) з підтвердженням на місці, без браузерного confirm():
// фокус переходить на «Ні»/«Скасувати», Esc скасовує й повертає фокус на кнопку.

import { useEffect, useRef, useState } from "react";

import { Icon } from "./Icon";

export type ClearListTexts = {
  /** Кнопка: «Очистити кошик» */
  trigger: string;
  /** Питання поруч із кнопками підтвердження: «Очистити все?»; null — без питання */
  question: string | null;
  confirm: string;
  cancel: string;
  /** aria-label групи підтвердження */
  groupLabel: string;
  /** Оголошення для скрінрідера після очищення */
  cleared: string;
};

type ClearListButtonProps = {
  texts: ClearListTexts;
  onClear: () => void;
  /** Оголошення для скрінрідера (aria-live живе в батьківському компоненті — він не зникає зі списком) */
  announce: (message: string) => void;
  /** link — текстова кнопка (кошик); outline — контурна з іконкою смітника (обране) */
  variant?: "link" | "outline";
};

const triggerClass = {
  link: "rounded-full px-2 py-2 text-[15px] font-semibold text-coral-ink hover:underline",
  outline:
    "flex h-11 items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold text-navy hover:border-navy",
};

export function ClearListButton({ texts, onClear, announce, variant = "link" }: ClearListButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (confirming) noRef.current?.focus();
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [confirming]);

  const cancel = () => {
    restoreFocus.current = true;
    setConfirming(false);
    announce("Очищення скасовано");
  };

  if (!confirming) {
    return (
      <button ref={triggerRef} type="button" onClick={() => setConfirming(true)} className={triggerClass[variant]}>
        {variant === "outline" && <Icon name="trash" size={16} strokeWidth={2} />}
        {texts.trigger}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={texts.groupLabel}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
      className="flex flex-wrap items-center gap-2.5"
    >
      {/* < 640px питання — окремим рядком: дві кнопки під ним уміщаються в один ряд */}
      {texts.question && <span className="basis-full text-[15px] font-semibold text-ink sm:basis-auto">{texts.question}</span>}
      <button
        type="button"
        onClick={() => {
          onClear();
          announce(texts.cleared);
        }}
        className="h-11 rounded-full bg-coral-ink px-4 text-sm font-bold text-white hover:bg-coral-ink/90"
      >
        {texts.confirm}
      </button>
      <button
        ref={noRef}
        type="button"
        onClick={cancel}
        className="h-11 rounded-full border border-line-strong bg-white px-4 text-sm font-bold text-navy hover:border-navy"
      >
        {texts.cancel}
      </button>
    </div>
  );
}
