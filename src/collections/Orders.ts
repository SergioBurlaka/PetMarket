import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { isAdmin, isStaff } from "@/access";
import { kopiykyField } from "@/fields";
import { nextOrderNumber, yearInKyiv } from "@/lib/orderNumber";
import type { Order } from "@/payload-types";

// Замовлення. З сайту створюються лише сервером (src/lib/orders/createOrder.ts, overrideAccess) —
// публічного доступу до колекції немає. Залишок при оформленні не списується: це робить менеджер.

// Номер видає лише сервер: значення з запиту ігнорується, а при оновленні
// лишається незмінним — інакше через API можна «перескочити» нумерацію
const assignOrderNumber: CollectionBeforeChangeHook<Order> = async ({ data, operation, originalDoc, req }) => {
  if (operation === "update") return { ...data, orderNumber: originalDoc?.orderNumber };
  // Найбільший номер (рядкове сортування = хронологічне завдяки формату «РРРР-NNNNNN»);
  // якщо він з минулого року, nextOrderNumber почне нумерацію з 000001
  const { docs } = await req.payload.find({
    collection: "orders",
    sort: "-orderNumber",
    limit: 1,
    depth: 0,
    select: { orderNumber: true },
    overrideAccess: true,
    req,
  });
  // Одночасні замовлення можуть отримати однаковий номер — тоді збереження другого
  // впаде на unique-індексі orderNumber, а не створить дубль
  return { ...data, orderNumber: nextOrderNumber(yearInKyiv(), docs[0]?.orderNumber) };
};

const isNovaPoshta = (data: Partial<Order> | undefined) => data?.deliveryMethod === "nova_poshta";
const isPickup = (data: Partial<Order> | undefined) => data?.deliveryMethod === "pickup";

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { singular: "Замовлення", plural: "Замовлення" },
  admin: {
    useAsTitle: "orderNumber",
    defaultColumns: ["orderNumber", "customerName", "phone", "totalKopiyky", "deliveryMethod", "status", "source", "createdAt"],
    group: "Магазин",
  },
  defaultSort: "-createdAt",
  access: {
    create: isStaff,
    read: isStaff,
    update: isStaff,
    delete: isAdmin,
  },
  hooks: { beforeChange: [assignOrderNumber] },
  fields: [
    {
      name: "orderNumber",
      type: "text",
      label: "Номер",
      unique: true,
      index: true,
      admin: { readOnly: true, position: "sidebar", description: "Генерується автоматично." },
    },
    {
      name: "status",
      type: "select",
      label: "Статус",
      required: true,
      defaultValue: "new",
      options: [
        { label: "Нове", value: "new" },
        { label: "Підтверджено", value: "confirmed" },
        { label: "Готове до видачі", value: "ready" },
        { label: "Відправлено", value: "shipped" },
        { label: "Виконано", value: "done" },
        { label: "Скасовано", value: "cancelled" },
      ],
      index: true,
      admin: { position: "sidebar" },
    },
    {
      name: "source",
      type: "select",
      label: "Джерело",
      required: true,
      defaultValue: "admin",
      options: [
        { label: "Сайт", value: "site" },
        { label: "Адмінка", value: "admin" },
      ],
      admin: { position: "sidebar", readOnly: true },
    },
    {
      // Ключ спроби оформлення з браузера: повторний запит (подвійний клік, повтор після збою мережі)
      // повертає вже створене замовлення замість дубля
      name: "checkoutKey",
      type: "text",
      unique: true,
      index: true,
      admin: { hidden: true },
    },
    {
      type: "row",
      fields: [
        { name: "customerName", type: "text", label: "Ім'я покупця", required: true },
        { name: "phone", type: "text", label: "Телефон", required: true },
      ],
    },
    {
      name: "items",
      type: "array",
      label: "Товари",
      labels: { singular: "Позиція", plural: "Позиції" },
      required: true,
      minRows: 1,
      admin: { description: "Знімок на момент замовлення: назва й ціна не змінюються разом із товаром." },
      fields: [
        { name: "product", type: "relationship", label: "Товар", relationTo: "products" },
        {
          type: "row",
          fields: [
            { name: "title", type: "text", label: "Назва", required: true },
            { name: "sku", type: "text", label: "Артикул", required: true },
            {
              name: "unit",
              type: "select",
              label: "Одиниця",
              required: true,
              options: [
                { label: "шт", value: "piece" },
                { label: "кг", value: "kg" },
              ],
            },
          ],
        },
        {
          type: "row",
          fields: [
            { name: "quantity", type: "number", label: "Кількість (шт / г)", required: true, min: 1 },
            kopiykyField("priceKopiyky", "Ціна, коп.", { required: true, description: "За штуку або за 1 кг." }),
            kopiykyField("totalKopiyky", "Сума, коп.", { required: true }),
          ],
        },
        {
          type: "row",
          fields: [
            { name: "packLabel", type: "text", label: "Фасування", admin: { description: "Напр. «2 кг»." } },
            {
              name: "preorder",
              type: "checkbox",
              label: "Під замовлення",
              defaultValue: false,
              admin: { description: "На складі не вистачало на момент оформлення." },
            },
          ],
        },
      ],
    },
    kopiykyField("totalKopiyky", "Сума замовлення, коп.", { required: true }),
    {
      name: "deliveryMethod",
      type: "select",
      label: "Доставка",
      required: true,
      options: [
        { label: "Нова Пошта", value: "nova_poshta" },
        { label: "Самовивіз з магазину", value: "pickup" },
      ],
    },
    {
      type: "row",
      admin: { condition: isNovaPoshta },
      fields: [
        { name: "npCity", type: "text", label: "Місто (НП)" },
        { name: "npCityRef", type: "text", label: "Ref міста", admin: { readOnly: true } },
      ],
    },
    {
      type: "row",
      admin: { condition: isNovaPoshta },
      fields: [
        { name: "npWarehouse", type: "text", label: "Відділення (НП)" },
        { name: "npWarehouseRef", type: "text", label: "Ref відділення", admin: { readOnly: true } },
      ],
    },
    {
      name: "npWarehouseKind",
      type: "select",
      label: "Тип пункту (НП)",
      options: [
        { label: "Відділення", value: "branch" },
        { label: "Поштомат", value: "postomat" },
      ],
      admin: { condition: isNovaPoshta, readOnly: true },
    },
    {
      name: "npVerified",
      type: "checkbox",
      label: "Пункт НП перевірено",
      admin: {
        condition: isNovaPoshta,
        readOnly: true,
        position: "sidebar",
        description:
          "Відмічено — пункт вибрано з підказок і сервер звірив його з API НП. Не відмічено — НП не відповіла під час оформлення або адресу введено вручну: перевірте перед відправкою.",
      },
    },
    { name: "store", type: "relationship", label: "Магазин самовивозу", relationTo: "stores", admin: { condition: isPickup } },
    {
      // Результат сповіщення в Telegram-групу магазину (src/lib/notify). Пише лише сервер після оформлення;
      // обидва порожні — сповіщення вимкнені (не задано TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) або замовлення з адмінки
      name: "notification",
      type: "group",
      label: "Сповіщення",
      admin: { position: "sidebar" },
      access: { create: () => false, update: () => false },
      fields: [
        {
          name: "telegramSentAt",
          type: "date",
          label: "Надіслано в Telegram",
          admin: { readOnly: true, date: { pickerAppearance: "dayAndTime", displayFormat: "dd.MM.yyyy HH:mm" } },
        },
        { name: "telegramError", type: "text", label: "Помилка Telegram", admin: { readOnly: true } },
      ],
    },
    { name: "comment", type: "textarea", label: "Коментар покупця" },
    { name: "managerNote", type: "textarea", label: "Нотатка менеджера" },
  ],
};
