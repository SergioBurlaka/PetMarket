// Картки товарів для сторінки «Обране». Обране живе в браузері — сервер отримує лише id.

import config from "@payload-config";
import { getPayload } from "payload";

import { type ProductCardView, toProductCard } from "@/lib/productView";

import { getCategoryTree } from "./catalog";
import { favoritesWhere } from "./filters";
import { PRODUCT_CARD_POPULATE, PRODUCT_CARD_SELECT } from "./productCard";
import { AS_VISITOR } from "./site";

/**
 * Опубліковані товари з цими id — ті самі картки, що в каталозі (порядок — як прийшло з БД;
 * впорядковує виклик). Знятий з публікації чи видалений товар просто не повертається.
 *
 * БЕЗ КЕШУ — навмисно, не «оптимізувати» через cached(): список id у кожного покупця свій,
 * тож кешування кожної комбінації роздувало б кеш без меж (як ціна в каталозі). Запит один
 * (id in […], до 200 id) і легкий. А ще так знятий з публікації товар зникає з «Обраного» одразу,
 * без очікування скидання кешу.
 */
export async function findFavoriteCards(ids: string[]): Promise<ProductCardView[]> {
  if (ids.length === 0) return [];
  const payload = await getPayload({ config });
  // Дерево категорій (іконка заглушки фото) — з кешу, тож запит до БД так і лишається один
  const [{ docs }, tree] = await Promise.all([
    payload.find({
      collection: "products",
      where: favoritesWhere(ids.map(Number)),
      pagination: false,
      depth: 1,
      select: PRODUCT_CARD_SELECT,
      populate: PRODUCT_CARD_POPULATE,
      ...AS_VISITOR,
    }),
    getCategoryTree(),
  ]);
  return docs.map((p) => toProductCard(p, tree));
}
