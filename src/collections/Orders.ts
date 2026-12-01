import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { isAdmin, isStaff } from "@/access";
import { kopiykyField } from "@/fields";
import { nextOrderNumber, yearInKyiv } from "@/lib/orderNumber";
import type { Order } from "@/payload-types";

// Лише схема замовлення. Оформлення з сайту (публічне створення, перерахунок цін
// на сервері, списання зі складу) — у наступних завданнях.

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
    defaultColumns: ["orderNumber", "customerName", "phone", "totalKopiyky", "deliveryMethod", "status", "createdAt"],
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
    { name: "store", type: "relationship", label: "Магазин самовивозу", relationTo: "stores", admin: { condition: isPickup } },
    { name: "comment", type: "textarea", label: "Коментар покупця" },
    { name: "managerNote", type: "textarea", label: "Нотатка менеджера" },
  ],
};
