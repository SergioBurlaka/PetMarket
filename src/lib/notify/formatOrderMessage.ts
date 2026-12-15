// Текст сповіщення про нове замовлення для Telegram-групи магазину (parse_mode: HTML).
// Чиста функція: усе, що треба менеджеру, щоб передзвонити, — без звернень до бази й мережі.

import { pluralUk } from "../catalog/text";
import { formatUah } from "../format";
import { warehouseLabelFrom } from "../novaPoshta/warehouses";
import type { CreatedOrder } from "../orders/createOrder";
import { formatPhone } from "../phone";
import { formatWeight } from "../weight";

/** Ліміт довжини повідомлення в Telegram */
export const TELEGRAM_TEXT_LIMIT = 4096;
/** Довший коментар обрізається — щоб він не витіснив список товарів */
export const COMMENT_PREVIEW_MAX = 500;

/** Дані покупця в HTML-розмітці Telegram: лише ці три символи мають значення */
export const escapeHtml = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const compact = (text: string): string => text.toLowerCase().replace(/\s+/g, "");

/**
 * Назва позиції з фасуванням: «Сухий корм для котів» + «2 кг» → «Сухий корм для котів, 2 кг».
 * Якщо назва вже містить фасування (без урахування регістру й пробілів: «2 кг» = «2кг») — не дублюємо.
 */
export function lineTitle(title: string, packLabel: string | null | undefined): string {
  const pack = packLabel?.trim();
  if (!pack || compact(title).includes(compact(pack))) return title;
  return `${title}, ${pack}`;
}

const truncate = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max).trimEnd()}…` : text);

const uah = (kopiyky: number): string => `${formatUah(kopiyky)} ₴`;

type Item = CreatedOrder["items"][number];

function itemLine(item: Item): string {
  const title = escapeHtml(lineTitle(item.title, item.packLabel));
  const amount = item.unit === "kg" ? ` — ${formatWeight(item.quantity)}` : ` × ${item.quantity}`;
  const preorder = item.preorder ? " ⏳ передзамовлення" : "";
  return `• ${title}${amount} — ${uah(item.totalKopiyky)}${preorder}`;
}

function deliveryLines(order: CreatedOrder): string[] {
  if (order.deliveryMethod === "pickup") {
    return [`🏬 Самовивіз: ${escapeHtml(order.storeAddress ?? "магазин не вказано")}`];
  }
  // «відділення №12», якщо пункт вибрано з підказок НП; ручне введення — як написав покупець
  const point = warehouseLabelFrom(order.npWarehouseKind, order.npWarehouse) ?? order.npWarehouse ?? "";
  const place = [order.npCity, point].filter(Boolean).join(", ");
  const lines = [`🚚 Нова Пошта: ${escapeHtml(place)}`];
  if (order.npVerified === false) lines.push("   ⚠️ Пункт не перевірено через НП — уточніть");
  return lines;
}

const moreItems = (n: number): string => `…і ще ${n} ${pluralUk(n, ["позиція", "позиції", "позицій"])}`;

/** siteUrl — публічна адреса сайту без «/» у кінці (посилання на замовлення в адмінці) */
export function formatOrderMessage(order: CreatedOrder, siteUrl: string): string {
  const build = (shownItems: number): string => {
    const hidden = order.items.length - shownItems;
    return [
      `🛒 <b>Нове замовлення № ${escapeHtml(order.orderNumber)}</b>`,
      "",
      `👤 ${escapeHtml(order.customerName)} · ${escapeHtml(formatPhone(order.phone) ?? order.phone)}`,
      ...deliveryLines(order),
      "",
      "<b>Товари</b>",
      ...order.items.slice(0, shownItems).map(itemLine),
      ...(hidden > 0 ? [moreItems(hidden)] : []),
      "",
      // Сума — завжди повна, навіть якщо частину позицій сховано
      `<b>Разом: ${uah(order.totalKopiyky)}</b>`,
      ...(order.comment ? [`💬 Коментар: ${escapeHtml(truncate(order.comment, COMMENT_PREVIEW_MAX))}`] : []),
      "",
      `<a href="${escapeHtml(siteUrl)}/admin/collections/orders/${order.id}">Відкрити в адмінці</a>`,
    ].join("\n");
  };

  // Не влізло в ліміт — ховаємо позиції з кінця, поки не влізе
  for (let shown = order.items.length; shown > 0; shown--) {
    const text = build(shown);
    if (text.length <= TELEGRAM_TEXT_LIMIT) return text;
  }
  return build(0);
}
