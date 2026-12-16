// Дані для кошика й оформлення: товари за артикулами, магазин, замовлення за ключем, створення замовлення.
// Без кешу: ціни й наявність мають бути актуальні на момент запиту.

import config from "@payload-config";
import { getPayload } from "payload";

import type { OrderDraft, StoredOrder } from "@/lib/orders/createOrder";
import type { NotificationResult } from "@/lib/notify/notifyNewOrder";
import { offersFromProducts, type SkuOffer } from "@/lib/orders/offers";

import { PUBLISHED } from "./filters";
import { AS_VISITOR } from "./site";

/** Опубліковані товари, у яких є хоч один з артикулів (сам товар чи фасування) */
export async function findOffers(skus: string[]): Promise<Map<string, SkuOffer>> {
  if (skus.length === 0) return new Map();
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "products",
    where: { and: [PUBLISHED, { or: [{ sku: { in: skus } }, { "variants.sku": { in: skus } }] }] },
    pagination: false,
    depth: 1,
    select: {
      title: true,
      slug: true,
      sku: true,
      unit: true,
      priceKopiyky: true,
      stockQuantity: true,
      minGrams: true,
      stepGrams: true,
      variants: true,
      brand: true,
      images: true,
      // Лише id: іконка заглушки фото в кошику — з кешованого дерева категорій (quoteCart)
      category: true,
    },
    populate: {
      brands: { name: true },
      categories: { slug: true },
      media: { sizes: { thumbnail: { url: true, filename: true }, card: { url: true, filename: true } } },
    },
    ...AS_VISITOR,
  });
  return offersFromProducts(docs);
}

export async function findStoreAddress(id: number): Promise<string | null> {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "stores",
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    select: { address: true },
    ...AS_VISITOR,
  });
  return docs[0]?.address ?? null;
}

// Замовлення закриті для відвідувачів — читає й створює їх лише сервер (overrideAccess)

export async function findOrderByKey(key: string): Promise<StoredOrder | null> {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "orders",
    where: { checkoutKey: { equals: key } },
    limit: 1,
    depth: 1,
    select: {
      orderNumber: true,
      phone: true,
      deliveryMethod: true,
      npCity: true,
      npWarehouse: true,
      npWarehouseKind: true,
      store: true,
    },
    populate: { stores: { address: true } },
    overrideAccess: true,
  });
  const order = docs[0];
  if (!order?.orderNumber) return null;
  return {
    orderNumber: order.orderNumber,
    phone: order.phone,
    deliveryMethod: order.deliveryMethod,
    npCity: order.npCity ?? null,
    npWarehouse: order.npWarehouse ?? null,
    npWarehouseKind: order.npWarehouseKind ?? null,
    storeAddress: typeof order.store === "object" && order.store ? order.store.address : null,
  };
}

export async function insertOrder(draft: OrderDraft): Promise<{ id: number; orderNumber: string }> {
  const payload = await getPayload({ config });
  const order = await payload.create({ collection: "orders", data: draft, depth: 0, overrideAccess: true });
  return { id: order.id, orderNumber: order.orderNumber ?? "" };
}

/**
 * Результат сповіщення в Telegram — у групу «Сповіщення». Payload перезаписує документ цілком
 * (прочитати → злити → записати), але значення інших полів ті самі: хук orders при оновленні лише
 * зберігає номер, склад від замовлень не залежить.
 */
export async function saveOrderNotification(id: number, result: NotificationResult): Promise<void> {
  const payload = await getPayload({ config });
  await payload.update({ collection: "orders", id, data: { notification: result }, depth: 0, overrideAccess: true });
}
