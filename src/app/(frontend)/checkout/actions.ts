"use server";

// Server action оформлення — публічний POST-ендпоінт. Тут лише вхід (IP, час) і залежності;
// перевірки, ціни й створення — у createOrder (src/lib/orders/createOrder.ts, покрито тестами).

import { headers } from "next/headers";

import { createOrder, type PlaceOrderResult } from "@/lib/orders/createOrder";
import { formTokenSecret } from "@/lib/orders/formToken";
import { findOffers, findOrderByKey, findStoreAddress, insertOrder } from "@/lib/queries/checkout";
import { createMemoryRateLimiter } from "@/lib/rateLimit";

// 5 спроб оформлення на 10 хв з одного IP. Реалізація в пам'яті процесу — див. технічний борг у README
const rateLimiter = createMemoryRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

/** IP клієнта з заголовків проксі; за відсутності — спільний ключ (ліміт тоді спільний для всіх) */
async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
}

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  return createOrder(
    input,
    { ip: await clientIp(), now: Date.now() },
    {
      secret: formTokenSecret(),
      rateLimiter,
      findOffers,
      findStoreAddress,
      findOrderByKey,
      insertOrder,
      // Без IP, імені й телефону — лише причина, щоб бачити, чи не ріже фільтр живих покупців
      logRejected: (reason) => console.warn("[checkout] rejected", { reason }),
      logError: (error) => console.error("[checkout] failed", error instanceof Error ? error.message : error),
    },
  );
}
