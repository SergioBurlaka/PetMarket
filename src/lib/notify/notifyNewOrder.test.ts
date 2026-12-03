import { describe, expect, it } from "vitest";

import type { CreatedOrder } from "../orders/createOrder";
import { createOrderNotifier, type NotificationResult, type OrderNotifierDeps } from "./notifyNewOrder";

const ORDER: CreatedOrder = {
  id: 7,
  orderNumber: "2026-000007",
  status: "new",
  source: "site",
  checkoutKey: "k",
  customerName: "Олена Коваль",
  phone: "+380671234567",
  items: [{ product: 1, title: "Миска", sku: "BOWL", unit: "piece", quantity: 1, priceKopiyky: 25000, totalKopiyky: 25000, packLabel: null, preorder: false }],
  totalKopiyky: 25000,
  deliveryMethod: "pickup",
  store: 2,
  storeAddress: "вул. Чарівна, 145г",
};

function setup(patch: Partial<OrderNotifierDeps> = {}, replies: Response[] = []) {
  let fetchCalls = 0;
  const saved: [number, NotificationResult][] = [];
  const warnings: string[] = [];
  const errors: unknown[][] = [];
  const deps: OrderNotifierDeps = {
    token: "123:TOKEN",
    chatId: "-100123",
    siteUrl: "http://localhost:3000",
    saveResult: async (id, result) => {
      saved.push([id, result]);
    },
    fetch: (async () => {
      fetchCalls++;
      return replies.shift() ?? new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as unknown as typeof fetch,
    sleep: async () => {},
    now: () => new Date("2026-12-03T10:00:00.000Z"),
    warn: (message) => warnings.push(message),
    logError: (...args) => errors.push(args),
    ...patch,
  };
  return { notify: createOrderNotifier(deps), saved, warnings, errors, fetchCalls: () => fetchCalls };
}

describe("notifyNewOrder", () => {
  it("без змінних — fetch не викликається, попередження одне на процес", async () => {
    const env = setup({ token: undefined, chatId: "" });
    await env.notify(ORDER);
    await env.notify(ORDER);
    expect(env.fetchCalls()).toBe(0);
    expect(env.saved).toEqual([]);
    expect(env.warnings).toEqual(["сповіщення в Telegram вимкнені: не задано TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID"]);
  });

  it("успіх — у замовленні час надсилання", async () => {
    const env = setup();
    await env.notify(ORDER);
    expect(env.fetchCalls()).toBe(1);
    expect(env.saved).toEqual([[7, { telegramSentAt: "2026-12-03T10:00:00.000Z", telegramError: null }]]);
  });

  it("помилка Telegram — у замовленні текст помилки, у лозі лише номер і помилка", async () => {
    const env = setup({}, [new Response(JSON.stringify({ ok: false, description: "Forbidden: bot was kicked from the group chat" }), { status: 403 })]);
    await env.notify(ORDER);
    expect(env.saved).toEqual([[7, { telegramSentAt: null, telegramError: "Telegram 403: Forbidden: bot was kicked from the group chat" }]]);
    const logged = JSON.stringify(env.errors);
    expect(logged).toContain("2026-000007");
    expect(logged).not.toContain("Олена");
    expect(logged).not.toContain("380671234567");
    expect(logged).not.toContain("TOKEN");
  });

  it("збій запису статусу — не кидає, пише в лог", async () => {
    const env = setup({
      saveResult: async () => {
        throw new Error('Failed query: update "orders" set "customer_name" = $1\nparams: Олена Коваль,+380671234567');
      },
    });
    await expect(env.notify(ORDER)).resolves.toBeUndefined();
    expect(env.errors).toHaveLength(1);
    expect(JSON.stringify(env.errors)).not.toMatch(/Олена|380671234567/);
  });
});
