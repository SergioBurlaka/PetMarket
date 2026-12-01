import type { NumberField, TextField, TextFieldSingleValidation } from "payload";

import { slugify } from "@/lib/slugify";

/**
 * Slug для URL: якщо менеджер його не ввів — генерується з поля-джерела
 * транслітерацією («Сухий корм» → «sukhyi-korm»).
 * validate — додаткова перевірка вже нормалізованого slug (напр. зарезервовані слова).
 */
export const slugField = (sourceField: string, validate?: TextFieldSingleValidation): TextField => ({
  name: "slug",
  type: "text",
  label: "Slug (для URL)",
  unique: true,
  index: true,
  ...(validate ? { validate } : {}),
  admin: {
    position: "sidebar",
    description: "Заповнюється автоматично з назви, якщо лишити порожнім.",
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === "string" && value.trim()) return slugify(value);
        const source = data?.[sourceField];
        return typeof source === "string" ? slugify(source) : value;
      },
    ],
  },
});

const mustBeInteger = (value: unknown, label: string): true | string =>
  value === null || value === undefined || Number.isInteger(value)
    ? true
    : `${label}: потрібне ціле число`;

/** Ціна в копійках: ціле число ≥ 0 (гроші в магазині — лише копійки) */
export const kopiykyField = (
  name: string,
  label: string,
  options: { required?: boolean; description?: string } = {},
): NumberField => ({
  name,
  type: "number",
  label,
  required: options.required,
  min: 0,
  admin: {
    description: options.description ?? "У копійках: 129,50 ₴ = 12950.",
    step: 1,
  },
  validate: (value: number | null | undefined) => mustBeInteger(value, label),
});

/** Залишок на складі: ціле число ≥ 0 — штуки або грами (склад спільний на всі магазини) */
export const stockQuantityField = (): NumberField => ({
  name: "stockQuantity",
  type: "number",
  label: "Залишок (шт / г)",
  required: true,
  defaultValue: 0,
  min: 0,
  admin: {
    description: "Для товару поштучно — штуки, на вагу — грами. Склад один на всі магазини.",
    step: 1,
  },
  validate: (value: number | null | undefined) => mustBeInteger(value, "Залишок"),
  // Копія товару не отримує чужий залишок «з нічого» — товар на складі не подвоюється
  hooks: { beforeDuplicate: [() => 0] },
});
