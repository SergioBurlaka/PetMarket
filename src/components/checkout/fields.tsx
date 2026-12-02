"use client";

// Поля форми оформлення за макетом: підпис, поле 52 px, підказка або помилка під ним.
// Помилка: рамка 2px coral-ink, фон error-soft, aria-invalid і aria-describedby на текст помилки.

import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

export const fieldId = (name: string) => `checkout-${name}`;
export const messageId = (name: string) => `checkout-${name}-message`;

const controlClass = (invalid: boolean) =>
  `w-full rounded-2xl px-4 text-base font-normal text-ink outline-none transition placeholder:text-subtle focus-visible:border-navy focus-visible:ring-2 focus-visible:ring-navy/20 ${
    invalid ? "border-2 border-coral-ink bg-error-soft" : "border border-line-strong bg-white"
  }`;

type Common = { name: string; label: string; error?: string; hint?: string; className?: string };

export function Message({ name, error, hint }: Pick<Common, "name" | "error" | "hint">) {
  if (error) {
    return (
      <span id={messageId(name)} className="text-[13px] font-medium text-coral-ink">
        {error}
      </span>
    );
  }
  return hint ? (
    <span id={messageId(name)} className="text-[13px] font-normal text-subtle">
      {hint}
    </span>
  ) : null;
}

export const describedBy = (name: string, error?: string, hint?: string) => (error || hint ? messageId(name) : undefined);

// Підказка чи помилка — поза <label>: інакше вона увійшла б і в назву поля, і в опис (прочиталась би двічі)

export function TextField({ name, label, error, hint, className = "", ...input }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={fieldId(name)} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={fieldId(name)}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={`h-[52px] ${controlClass(Boolean(error))}`}
        {...input}
      />
      <Message name={name} error={error} hint={hint} />
    </div>
  );
}

export function TextAreaField({ name, label, error, hint, className = "", ...input }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={fieldId(name)} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={fieldId(name)}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={`resize-y py-3.5 ${controlClass(Boolean(error))}`}
        {...input}
      />
      <Message name={name} error={error} hint={hint} />
    </div>
  );
}

/** Текст помилки групи радіо (спосіб отримання, магазин) — під групою, зв'язаний через aria-describedby */
export function GroupError({ name, error }: { name: string; error?: string }) {
  return error ? <Message name={name} error={error} /> : null;
}

export const groupDescribedBy = (name: string, error?: string) => (error ? messageId(name) : undefined);
