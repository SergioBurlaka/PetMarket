"use client";

// Поле з підказками за патерном WAI-ARIA 1.2 (combobox + listbox, «list autocomplete with manual selection»):
// фокус лишається в полі, активний варіант — через aria-activedescendant. ↓/↑ — по варіантах, Enter — вибрати,
// Esc — закрити, Tab — далі без вибору. Стан списку — чиста функція comboboxReducer (src/lib/combobox.ts).

import { type ReactNode, useEffect, useId, useReducer } from "react";

import { COMBOBOX_CLOSED, comboboxReducer } from "@/lib/combobox";

import { Icon } from "../Icon";
import { describedBy, fieldId, Message } from "./fields";

type ComboboxProps<T> = {
  /** Ім'я поля форми: id поля (фокус на першу помилку) і текст помилки */
  name: string;
  label: string;
  inputValue: string;
  onInputChange: (value: string) => void;
  options: T[];
  optionKey: (option: T) => string;
  renderOption: (option: T) => ReactNode;
  onSelect: (option: T) => void;
  /** Текст у списку замість варіантів чи над ними: «Шукаємо…», «Нічого не знайдено», підказка */
  message?: string | null;
  /** Підпис над варіантами («Популярні міста») */
  caption?: string | null;
  error?: string;
  hint?: string;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
};

export function Combobox<T>({
  name,
  label,
  inputValue,
  onInputChange,
  options,
  optionKey,
  renderOption,
  onSelect,
  message,
  caption,
  error,
  hint,
  disabled,
  placeholder,
  maxLength,
}: ComboboxProps<T>) {
  const [state, dispatch] = useReducer(comboboxReducer, COMBOBOX_CLOSED);
  const listId = useId();
  const optionId = (index: number) => `${listId}-option-${index}`;
  const optionsKey = options.map(optionKey).join("|");

  // Нові результати пошуку — підсвітка скидається (індекс указував би на інший пункт)
  useEffect(() => {
    dispatch({ type: "reset" });
  }, [optionsKey]);

  // Активний варіант завжди видно в прокручуваному списку
  useEffect(() => {
    if (state.active >= 0) document.getElementById(optionId(state.active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- optionId залежить лише від listId
  }, [state.active, listId]);

  const visible = state.open && !disabled && (options.length > 0 || Boolean(message));
  const choose = (option: T) => {
    onSelect(option);
    dispatch({ type: "close" });
  };

  // Озвучення для скрінрідера: повідомлення або кількість варіантів (сам список — без live-регіону)
  const announcement = !visible ? "" : message && options.length === 0 ? message : `Варіантів: ${options.length}`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId(name)} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <span
          // Фокус — рамка 2px navy, як у макеті (1px рамка + 1px ring, щоб поле не стрибало); і в полі з помилкою
          className={`flex h-[52px] items-center gap-2.5 rounded-2xl px-4 transition focus-within:ring-1 focus-within:ring-navy ${
            error ? "border-2 border-coral-ink bg-error-soft" : "border border-line-strong bg-white focus-within:border-navy"
          } ${disabled ? "opacity-60" : ""}`}
        >
          <Icon name="search" size={18} className="shrink-0 text-muted" />
          <input
            id={fieldId(name)}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={visible}
            aria-controls={listId}
            aria-activedescendant={visible && state.active >= 0 ? optionId(state.active) : undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(name, error, hint)}
            value={inputValue}
            disabled={disabled}
            placeholder={placeholder}
            maxLength={maxLength}
            onChange={(e) => {
              onInputChange(e.target.value);
              dispatch({ type: "open" });
            }}
            onFocus={() => dispatch({ type: "open" })}
            onClick={() => dispatch({ type: "open" })}
            onBlur={() => dispatch({ type: "close" })}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                dispatch({ type: "next", count: options.length });
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                dispatch({ type: "prev", count: options.length });
              } else if (e.key === "Enter" && visible && state.active >= 0 && options[state.active]) {
                // Вибір варіанта, а не відправка форми
                e.preventDefault();
                choose(options[state.active]);
              } else if (e.key === "Escape" && visible) {
                e.preventDefault();
                dispatch({ type: "close" });
              } else if (e.key === "Tab") {
                dispatch({ type: "close" });
              }
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-subtle disabled:cursor-not-allowed"
          />
        </span>

        {/* Список завжди в DOM (aria-controls указує на нього), прихований — коли закритий */}
        {/* mousedown усередині списку (і по смузі прокрутки) не знімає фокус з поля — інакше список закрився б */}
        <div
          hidden={!visible}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-[min(340px,55vh)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-1.5 shadow-popover"
        >
          {caption && options.length > 0 && <p className="px-3.5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-subtle">{caption}</p>}
          <ul id={listId} role="listbox" aria-label={label}>
            {options.map((option, index) => (
              <li
                key={optionKey(option)}
                id={optionId(index)}
                role="option"
                aria-selected={index === state.active}
                // mousedown, а не click: вибір до того, як поле могло б втратити фокус
                onMouseDown={() => choose(option)}
                onMouseMove={() => state.active !== index && dispatch({ type: "hover", index })}
                className={`flex min-h-11 cursor-pointer items-center rounded-xl px-3.5 py-2.5 text-[15px] leading-snug ${
                  index === state.active ? "bg-mist-strong" : ""
                }`}
              >
                {renderOption(option)}
              </li>
            ))}
          </ul>
          {message && <p className="px-3.5 py-3 text-sm text-muted">{message}</p>}
        </div>
      </div>
      <Message name={name} error={error} hint={hint} />
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
