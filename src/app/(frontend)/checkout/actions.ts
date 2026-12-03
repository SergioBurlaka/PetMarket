"use server";

// Server action оформлення — публічний POST-ендпоінт. Тут лише вхід (IP, час) і залежності;
// перевірки, ціни й створення — у createOrder (src/lib/orders/createOrder.ts, покрито тестами).

import { headers } from "next/headers";
import { after } from "next/server";

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { logSafeMessage } from "@/lib/logSafe";
import { createOrderNotifier } from "@/lib/notify/notifyNewOrder";
import { findWarehouse } from "@/lib/novaPoshta/service";
import { createOrder, type PlaceOrderResult } from "@/lib/orders/createOrder";
import { formTokenSecret } from "@/lib/orders/formToken";
import { findOffers, findOrderByKey, findStoreAddress, insertOrder, saveOrderNotification } from "@/lib/queries/checkout";
import { createMemoryRateLimiter } from "@/lib/rateLimit";
import { SITE_URL } from "@/lib/siteUrl";

// 5 спроб оформлення на 10 хв з одного IP. Реалізація в пам'яті процесу — див. технічний борг у README
const rateLimiter = createMemoryRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

// Сповіщення менеджерів у Telegram-групу. Змінні — лише серверні; без них оформлення працює,
// у лозі одне попередження на процес
const notifyNewOrder = createOrderNotifier({
  token: process.env.TELEGRAM_BOT_TOKEN,
  chatId: process.env.TELEGRAM_CHAT_ID,
  siteUrl: SITE_URL,
  saveResult: saveOrderNotification,
  warn: (message) => console.warn(`[telegram] ${message}`),
  logError: (message, details) => console.error(`[telegram] ${message}`, details),
});

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const h = await headers();
  return createOrder(
    input,
    { ip: clientIpFrom((name) => h.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS)), now: Date.now() },
    {
      secret: formTokenSecret(),
      rateLimiter,
      findOffers,
      findStoreAddress,
      findNpWarehouse: findWarehouse,
      findOrderByKey,
      insertOrder,
      // after(): відповідь покупцю не чекає на Telegram, а надсилання не губиться після відповіді
      onCreated: (order) => after(() => notifyNewOrder(order)),
      // Без IP, імені й телефону — лише причина, щоб бачити, чи не ріже фільтр живих покупців
      logRejected: (reason) => console.warn("[checkout] rejected", { reason }),
      // Без параметрів запиту до БД: у них ім'я й телефон покупця
      logError: (error) => console.error("[checkout] failed", logSafeMessage(error)),
    },
  );
}
