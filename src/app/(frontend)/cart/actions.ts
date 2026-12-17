"use server";

// Актуальні ціни й наявність для кошика: браузер надсилає лише артикули, усе інше — з бази.
// Публічний ендпоінт із запитом до БД — тож теж з лімітом за IP (вищим, ніж в оформлення).

import { headers } from "next/headers";
import { z } from "zod";

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { type CartQuoteLine, quoteLines } from "@/lib/orders/offers";
import { MAX_ORDER_LINES } from "@/lib/orders/schema";
import { getCategoryTree } from "@/lib/queries/catalog";
import { findOffers } from "@/lib/queries/checkout";
import { createMemoryRateLimiter } from "@/lib/rateLimit";

const skusSchema = z.array(z.string().trim().min(1).max(100)).max(MAX_ORDER_LINES);

// 60 запитів на хвилину з IP: кошик питає сервер лише про нові артикули
const rateLimiter = createMemoryRateLimiter({ limit: 60, windowMs: 60 * 1000 });

/** null — зіпсований запит або ліміт: кошик покаже збережені ціни, остаточно їх перевірить оформлення */
export async function quoteCart(skus: unknown): Promise<CartQuoteLine[] | null> {
  const parsed = skusSchema.safeParse(skus);
  if (!parsed.success) return null;
  const h = await headers();
  const ip = clientIpFrom((name) => h.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS));
  if (!(await rateLimiter.hit(ip, Date.now())).allowed) return null;
  // Дерево категорій (іконка заглушки фото) — з кешу; запит до БД лишається один — findOffers
  const [offers, tree] = await Promise.all([findOffers(parsed.data), getCategoryTree()]);
  return quoteLines(parsed.data, offers, tree);
}
