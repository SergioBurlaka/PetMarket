"use client";

// Поле ваги в грамах з −/+ на крок — спільне для сторінки товару (WeightPicker) і кошика.
// Введене значення застосовується на blur / Enter: округлюється до кроку й обмежується мінімумом…10 кг.

import { useId, useState } from "react";

import { formatWeight, maxWeight, minWeight, normalizeGrams, parseGrams, type WeightRules } from "@/lib/weight";

import { Stepper } from "./Stepper";

type WeightInputProps = {
  rules: WeightRules;
  grams: number;
  onChange: (grams: number) => void;
  /** Підпис групи для скрінрідера: «Вага» або «Вага: <назва товару>» */
  label?: string;
  /** page — підказка праворуч (сторінка товару), compact — під полем (рядок кошика) */
  variant?: "page" | "compact";
};

export function WeightInput({ rules, grams, onChange, label = "Вага", variant = "page" }: WeightInputProps) {
  const inputId = useId();
  const hintId = useId();
  // Текст поля окремо від застосованої ваги: поки покупець друкує, «7» ще не стає мінімумом
  const [text, setText] = useState(String(grams));
  const [notice, setNotice] = useState("");
  // Вага, яку поле показує, і вага, яку воно саме щойно застосувало
  const [shown, setShown] = useState(grams);
  const [applied, setApplied] = useState(grams);

  // Вагу змінили ззовні (швидкі кнопки, інша вкладка) — оновити текст, стару підказку прибрати
  if (grams !== shown) {
    setShown(grams);
    setText(String(grams));
    if (grams !== applied) setNotice("");
  }

  const apply = (next: number, message = "") => {
    setApplied(next);
    setText(String(next));
    setNotice(message);
    onChange(next);
  };

  const commitText = () => {
    const parsed = parseGrams(text);
    if (parsed === null) {
      apply(grams, "Введіть вагу цілим числом у грамах");
      return;
    }
    const normalized = normalizeGrams(parsed, rules);
    apply(normalized, normalized !== parsed ? `Округлили до ${formatWeight(normalized)}` : "");
  };

  const min = minWeight(rules);
  const max = maxWeight(rules);
  const compact = variant === "compact";

  return (
    <div className={compact ? "flex flex-col items-center gap-1" : "flex flex-wrap items-center gap-3.5"}>
      <Stepper
        label={label}
        onDecrement={() => apply(normalizeGrams(grams - rules.stepGrams, rules))}
        onIncrement={() => apply(normalizeGrams(grams + rules.stepGrams, rules))}
        canDecrement={grams > min}
        canIncrement={grams < max}
      >
        <label htmlFor={inputId} className="flex items-baseline gap-1 px-2">
          <span className="sr-only">Вага в грамах</span>
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={text}
            aria-describedby={hintId}
            onChange={(e) => setText(e.target.value.replace(/[^\d\s]/g, ""))}
            onBlur={commitText}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitText();
              }
            }}
            className="w-16 border-b-2 border-line-strong bg-transparent text-center text-[17px] font-bold outline-none focus:border-navy"
          />
          <span className="text-[15px] font-semibold text-muted">г</span>
        </label>
      </Stepper>
      <span id={hintId} className={`flex flex-col gap-0.5 ${compact ? "items-center text-center" : ""}`}>
        <span className={compact ? "text-xs text-subtle" : "text-sm text-subtle"}>
          {compact ? `крок ${rules.stepGrams} г` : `мін. ${formatWeight(min)} · крок ${rules.stepGrams} г`}
        </span>
        <span aria-live="polite" className={compact ? "text-xs text-muted empty:hidden" : "min-h-[18px] text-[13px] text-muted"}>
          {notice}
        </span>
      </span>
    </div>
  );
}
