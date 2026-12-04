"use server";

// Картки для сторінки «Обране»: браузер надсилає лише id зі свого списку, усе інше — з бази.
// Публічний ендпоінт із запитом до БД — тож з лімітом за IP, як у кошика.

import { headers } from "next/headers";

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { parseFavoriteIds, reconcileFavorites } from "@/lib/favorites/favorites";
import type { ProductCardView } from "@/lib/productView";
import { findFavoriteCards } from "@/lib/queries/favorites";
import { createMemoryRateLimiter } from "@/lib/rateLimit";

export type FavoriteCards = {
  /** Картки, найновіші в обраному — першими */
  cards: ProductCardView[];
  /** Id, яких більше немає в продажу (видалені чи зняті з публікації), найновіші першими */
  missing: string[];
};

// 60 запитів на хвилину з IP: сторінка питає сервер лише про id, про які ще не питала
const rateLimiter = createMemoryRateLimiter({ limit: 60, windowMs: 60 * 1000 });

/**
 * БЕЗ КЕШУ — навмисно, не «оптимізувати»: список id у кожного покупця свій, кешування кожної
 * комбінації роздувало б кеш без меж (як ціна в каталозі); запит один (id in […], до 200) і легкий.
 * Тож знятий з публікації товар зникає з «Обраного» одразу. Деталі — findFavoriteCards.
 *
 * null — зіпсований запит або ліміт: сторінка покаже помилку, а список у браузері не чіпає
 * (інакше збій прибрав би з обраного все).
 */
export async function getFavoriteCards(input: unknown): Promise<FavoriteCards | null> {
  const ids = parseFavoriteIds(input);
  if (!ids) return null;
  const h = await headers();
  const ip = clientIpFrom((name) => h.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS));
  if (!(await rateLimiter.hit(ip, Date.now())).allowed) return null;

  const byId = new Map((await findFavoriteCards(ids)).map((card) => [card.id, card]));
  const { keep, removed } = reconcileFavorites(ids, byId.keys());
  return { cards: keep.flatMap((id) => byId.get(id) ?? []), missing: removed };
}
