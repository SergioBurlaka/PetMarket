"use client";

// Вибір ваги для товару на вагу: швидкі кнопки, поле грамів і −/+ з кроком.
// Введене значення застосовується на blur / Enter: округлюється до кроку й обмежується мінімумом…10 кг.

import { useId, useState } from "react";

import { formatWeight, maxWeight, minWeight, normalizeGrams, parseGrams, quickWeights, type WeightRules } from "@/lib/weight";

import { Stepper } from "./Stepper";

type WeightPickerProps = {
  rules: WeightRules;
  grams: number;
  onChange: (grams: number) => void;
};

export function WeightPicker({ rules, grams, onChange }: WeightPickerProps) {
  const inputId = useId();
  const hintId = useId();
  // Текст поля окремо від застосованої ваги: поки покупець друкує, «7» ще не стає мінімумом
  const [text, setText] = useState(String(grams));
  const [notice, setNotice] = useState("");

  const apply = (next: number, message = "") => {
    onChange(next);
    setText(String(next));
    setNotice(message);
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
  const quick = quickWeights(rules);

  return (
    <div className="flex flex-col gap-3.5">
      {quick.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className="text-[15px] font-bold">Скільки зважити?</span>
          <div className="flex flex-wrap gap-2">
            {quick.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={g === grams}
                onClick={() => apply(g)}
                className={`h-11 rounded-full px-4 text-sm font-semibold text-navy transition ${
                  g === grams ? "border-2 border-navy bg-mist" : "border border-line-strong bg-white hover:border-navy"
                }`}
              >
                {formatWeight(g)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3.5">
        <Stepper
          label="Вага"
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
        <span id={hintId} className="flex flex-col gap-0.5">
          <span className="text-sm text-subtle">
            мін. {formatWeight(min)} · крок {rules.stepGrams} г
          </span>
          <span aria-live="polite" className="min-h-[18px] text-[13px] text-muted">
            {notice}
          </span>
        </span>
      </div>
    </div>
  );
}
