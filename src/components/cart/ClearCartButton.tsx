"use client";

// «Очистити кошик» з підтвердженням на місці, без браузерного confirm():
// фокус переходить на «Ні», Esc скасовує й повертає фокус на кнопку.

import { useEffect, useRef, useState } from "react";

type ClearCartButtonProps = {
  onClear: () => void;
  /** Оголошення для скрінрідера (aria-live живе в батьківському компоненті — він не зникає з кошиком) */
  announce: (message: string) => void;
};

export function ClearCartButton({ onClear, announce }: ClearCartButtonProps) {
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
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-full px-2 py-2 text-[15px] font-semibold text-coral-ink hover:underline"
      >
        Очистити кошик
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Підтвердження очищення кошика"
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
      className="flex flex-wrap items-center gap-2.5"
    >
      <span className="text-[15px] font-semibold text-ink">Очистити все?</span>
      <button
        type="button"
        onClick={() => {
          onClear();
          announce("Кошик очищено");
        }}
        className="h-10 rounded-full bg-coral-ink px-4 text-sm font-bold text-white hover:bg-coral-ink/90"
      >
        Так, очистити
      </button>
      <button
        ref={noRef}
        type="button"
        onClick={cancel}
        className="h-10 rounded-full border border-line-strong bg-white px-4 text-sm font-bold text-navy hover:border-navy"
      >
        Ні
      </button>
    </div>
  );
}
