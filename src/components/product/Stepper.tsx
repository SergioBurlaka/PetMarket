// Кнопки −/+ навколо значення (кількість штук або поле ваги) — за макетом сторінки товару.

import type { ReactNode } from "react";

import { Icon } from "../Icon";

type StepperProps = {
  /** Підпис групи для скрінрідера: «Кількість», «Вага» */
  label: string;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement: boolean;
  canIncrement: boolean;
  children: ReactNode;
};

const buttonClass =
  "flex size-[42px] items-center justify-center rounded-full bg-mist-strong text-navy transition hover:bg-lavender disabled:cursor-not-allowed disabled:opacity-40";

export function Stepper({ label, onDecrement, onIncrement, canDecrement, canIncrement, children }: StepperProps) {
  return (
    <div role="group" aria-label={label} className="flex h-[54px] shrink-0 items-center rounded-full border border-line-strong px-1.5">
      <button type="button" aria-label="Менше" onClick={onDecrement} disabled={!canDecrement} className={buttonClass}>
        <Icon name="minus" size={18} strokeWidth={2} />
      </button>
      {children}
      <button type="button" aria-label="Більше" onClick={onIncrement} disabled={!canIncrement} className={buttonClass}>
        <Icon name="plus" size={18} strokeWidth={2} />
      </button>
    </div>
  );
}
