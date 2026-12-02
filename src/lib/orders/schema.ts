// Схема оформлення замовлення — одна для форми в браузері й для server action.
// Браузерна перевірка лише підказує покупцю; рішення приймає сервер (action — публічний POST).

import { z } from "zod";

import { NP_REF_PATTERN } from "../novaPoshta/query";
import { normalizePhone } from "../phone";

export const NAME_MIN = 2;
export const NAME_MAX = 60;
export const COMMENT_MAX = 500;
export const NP_CITY_MAX = 100;
export const NP_WAREHOUSE_MAX = 200;
/** Найбільше позицій в одному замовленні */
export const MAX_ORDER_LINES = 50;

export const checkoutMessages = {
  name: `Вкажіть ім'я та прізвище (${NAME_MIN}–${NAME_MAX} символів)`,
  phone: "Введіть номер повністю: +380 XX XXX XX XX",
  deliveryMethod: "Оберіть спосіб отримання",
  storeId: "Оберіть магазин",
  npCity: "Вкажіть місто",
  npWarehouse: "Вкажіть номер або адресу відділення чи поштомату",
  /** Ref-и з підказок не зійшлися (підмінені чи пункт закрився) — вибрати ще раз */
  npWarehouseInvalid: "Цього пункту немає в обраному місті — оберіть відділення чи поштомат ще раз",
  comment: `Коментар — до ${COMMENT_MAX} символів`,
} as const;

const contacts = {
  name: z.string().trim().min(NAME_MIN, checkoutMessages.name).max(NAME_MAX, checkoutMessages.name),
  phone: z
    .string()
    .max(40, checkoutMessages.phone)
    .refine((v) => normalizePhone(v) !== null, checkoutMessages.phone)
    .transform((v) => normalizePhone(v) as string),
  comment: z.string().trim().max(COMMENT_MAX, checkoutMessages.comment),
};

const requiredText = (max: number, message: string) => z.string().trim().min(1, message).max(max, message);

/** Ref НП або порожньо (ручне введення); у нижньому регістрі, як віддає НП */
const npRef = z
  .string()
  .trim()
  .refine((v) => v === "" || NP_REF_PATTERN.test(v), checkoutMessages.npWarehouseInvalid)
  .transform((v) => v.toLowerCase())
  .default("");

/** Дані форми. Поля доставки залежать від способу: самовивіз — магазин, Нова Пошта — місто й відділення */
export const checkoutFormSchema = z.discriminatedUnion(
  "deliveryMethod",
  [
    z.object({
      ...contacts,
      deliveryMethod: z.literal("pickup"),
      storeId: z.string().regex(/^\d{1,12}$/, checkoutMessages.storeId),
    }),
    z
      .object({
        ...contacts,
        deliveryMethod: z.literal("nova_poshta"),
        // Назви — для показу й на випадок, коли НП недоступна; з підказок сервер бере назви з відповіді НП
        npCity: requiredText(NP_CITY_MAX, checkoutMessages.npCity),
        npWarehouse: requiredText(NP_WAREHOUSE_MAX, checkoutMessages.npWarehouse),
        // Вибір з підказок: Ref міста й пункту та вид пункту. Ручні поля (фолбек) — усе порожнє
        npCityRef: npRef,
        npWarehouseRef: npRef,
        npWarehouseKind: z.enum(["branch", "postomat", ""]).default(""),
      })
      .refine(
        (f) => (f.npCityRef === "") === (f.npWarehouseRef === "") && (f.npWarehouseRef === "") === (f.npWarehouseKind === ""),
        { message: checkoutMessages.npWarehouseInvalid, path: ["npWarehouse"] },
      ),
  ],
  { error: checkoutMessages.deliveryMethod },
);

export type CheckoutForm = z.output<typeof checkoutFormSchema>;

/** Сирі значення полів форми (те, що в стані компонента) */
export type CheckoutFormValues = {
  name: string;
  phone: string;
  deliveryMethod: "pickup" | "nova_poshta";
  storeId: string;
  npCity: string;
  npWarehouse: string;
  /** Порожньо — ручне введення (НП недоступна) */
  npCityRef: string;
  npWarehouseRef: string;
  npWarehouseKind: "branch" | "postomat" | "";
  comment: string;
};

export type CheckoutField = keyof CheckoutFormValues;

/** Порядок полів на сторінці — фокус іде на перше поле з помилкою */
export const CHECKOUT_FIELDS: readonly CheckoutField[] = [
  "name",
  "phone",
  "deliveryMethod",
  "storeId",
  "npCity",
  "npWarehouse",
  "comment",
];

export type FieldErrors = Partial<Record<CheckoutField, string>>;

/** Перша помилка кожного поля; порожньо — форма валідна */
export function checkoutFieldErrors(values: unknown): FieldErrors {
  const result = checkoutFormSchema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as CheckoutField | undefined;
    if (field && CHECKOUT_FIELDS.includes(field) && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** Позиція, як її надсилає браузер: лише sku, кількість (шт або г) і ціна, яку бачив покупець */
export const orderLineSchema = z.object({
  sku: z.string().trim().min(1).max(100),
  /** Штуки для поштучного товару, грами — для товару на вагу */
  amount: z.number().int().positive().max(1_000_000),
  /** Ціна за штуку / 1 кг, яку покупець бачив, — лише для порівняння з базою, не як істина */
  seenPriceKopiyky: z.number().int().nonnegative(),
});

export type OrderLineInput = z.output<typeof orderLineSchema>;

/** Усе, що приходить у server action оформлення */
export const placeOrderSchema = z.object({
  form: checkoutFormSchema,
  lines: z
    .array(orderLineSchema)
    .min(1)
    .max(MAX_ORDER_LINES)
    .refine((lines) => new Set(lines.map((l) => l.sku)).size === lines.length, "Повторюваний артикул"),
  /** Сума, яку покупець бачив перед «Підтвердити» */
  seenTotalKopiyky: z.number().int().nonnegative(),
  /** Ключ спроби оформлення: повтор з тим самим ключем не створює дубль */
  idempotencyKey: z.uuid(),
  /** Підписаний сервером час рендера форми (formToken.ts) */
  formToken: z.string().max(200),
  /** Поле-пастка: людина його не бачить і не заповнює */
  extraNote: z.string().max(2000),
});

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;
export type PlaceOrderRequest = z.output<typeof placeOrderSchema>;
