"use client";

// Вибір ваги на сторінці товару: швидкі кнопки + спільне поле грамів з −/+ (WeightInput).

import { formatWeight, quickWeights, type WeightRules } from "@/lib/weight";

import { WeightInput } from "./WeightInput";

type WeightPickerProps = {
  rules: WeightRules;
  grams: number;
  onChange: (grams: number) => void;
};

export function WeightPicker({ rules, grams, onChange }: WeightPickerProps) {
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
                onClick={() => onChange(g)}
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

      <WeightInput rules={rules} grams={grams} onChange={onChange} />
    </div>
  );
}
