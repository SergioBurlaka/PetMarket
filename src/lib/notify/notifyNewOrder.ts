// Сповіщення менеджера про нове замовлення з сайту: текст → Telegram → результат у замовленні.
// Нічого не кидає: замовлення вже створене, збій сповіщення видно в адмінці (telegramError) і в лозі.

import type { CreatedOrder } from "../orders/createOrder";
import { formatOrderMessage } from "./formatOrderMessage";
import { sendTelegramMessage } from "./telegram";

/** Що записати в замовлення після спроби: час успіху або короткий текст помилки */
export type NotificationResult = { telegramSentAt: string; telegramError: null } | { telegramSentAt: null; telegramError: string };

export type OrderNotifierDeps = {
  /** TELEGRAM_BOT_TOKEN і TELEGRAM_CHAT_ID; не задано хоч одне — сповіщення вимкнені */
  token: string | undefined;
  chatId: string | undefined;
  siteUrl: string;
  saveResult: (orderId: number, result: NotificationResult) => Promise<void>;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
  /** Лише номер замовлення й текст помилки — без імені, телефону й токена */
  warn: (message: string) => void;
  logError: (message: string, details: { orderNumber: string; error: string }) => void;
};

/** Один notifier на процес: попередження про вимкнені сповіщення — лише раз, а не на кожне замовлення */
export function createOrderNotifier(deps: OrderNotifierDeps) {
  let warnedDisabled = false;

  return async function notifyNewOrder(order: CreatedOrder): Promise<void> {
    const token = deps.token?.trim();
    const chatId = deps.chatId?.trim();
    if (!token || !chatId) {
      if (!warnedDisabled) {
        warnedDisabled = true;
        const missing = [!token && "TELEGRAM_BOT_TOKEN", !chatId && "TELEGRAM_CHAT_ID"].filter(Boolean).join(", ");
        deps.warn(`сповіщення в Telegram вимкнені: не задано ${missing}`);
      }
      return;
    }

    let result: NotificationResult;
    try {
      await sendTelegramMessage(formatOrderMessage(order, deps.siteUrl), { token, chatId, fetch: deps.fetch, sleep: deps.sleep });
      result = { telegramSentAt: (deps.now?.() ?? new Date()).toISOString(), telegramError: null };
    } catch (error) {
      // TelegramError уже без токена; будь-яку іншу помилку не переказуємо — у ній міг бути URL
      const message = error instanceof Error && error.name === "TelegramError" ? error.message : "невідома помилка";
      deps.logError("сповіщення про замовлення не надіслано", { orderNumber: order.orderNumber, error: message });
      result = { telegramSentAt: null, telegramError: message };
    }

    try {
      await deps.saveResult(order.id, result);
    } catch (error) {
      deps.logError("не вдалося записати статус сповіщення", {
        orderNumber: order.orderNumber,
        error: error instanceof Error ? error.message : "невідома помилка",
      });
    }
  };
}
