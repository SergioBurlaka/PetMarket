import { describe, expect, it } from "vitest";

import type { CreatedOrder } from "../orders/createOrder";
import { COMMENT_PREVIEW_MAX, formatOrderMessage as format, lineTitle, TELEGRAM_TEXT_LIMIT } from "./formatOrderMessage";

/** Тисячі в сумах розділяє нерозривний пробіл (Intl, як на сайті) — у очікуваннях пишемо звичайний */
const formatOrderMessage = (...args: Parameters<typeof format>): string => format(...args).replace(/[  ]/g, " ");

const SITE = "https://mypets.example";

const item = (patch: Partial<CreatedOrder["items"][number]> = {}): CreatedOrder["items"][number] => ({
  product: 1,
  title: "Сухий корм для котів",
  sku: "PM-0001-2KG",
  unit: "piece",
  quantity: 2,
  priceKopiyky: 61725,
  totalKopiyky: 123450,
  packLabel: "2 кг",
  preorder: false,
  ...patch,
});

const order = (patch: Partial<CreatedOrder> = {}): CreatedOrder => ({
  id: 42,
  orderNumber: "2026-000123",
  status: "new",
  source: "site",
  checkoutKey: "k",
  customerName: "Олена",
  phone: "+380671234567",
  items: [item()],
  totalKopiyky: 123450,
  deliveryMethod: "nova_poshta",
  npCity: "Запоріжжя",
  npWarehouse: "Відділення №12 (до 200 кг): вул. Героїв Крут, 78",
  npWarehouseKind: "branch",
  npVerified: true,
  storeAddress: null,
  ...patch,
});

describe("lineTitle", () => {
  it("без фасування — назва як є", () => {
    expect(lineTitle("Шлейка для собак", null)).toBe("Шлейка для собак");
    expect(lineTitle("Шлейка для собак", "  ")).toBe("Шлейка для собак");
  });

  it("фасування дописується через кому", () => {
    expect(lineTitle("Сухий корм для котів", "2 кг")).toBe("Сухий корм для котів, 2 кг");
  });

  it("фасування вже є в назві — без дубля (регістр і пробіли не враховуються)", () => {
    expect(lineTitle("Сухий корм для котів, 2 кг", "2 кг")).toBe("Сухий корм для котів, 2 кг");
    expect(lineTitle("Сухий корм для котів 2КГ", "2 кг")).toBe("Сухий корм для котів 2КГ");
  });
});

describe("formatOrderMessage", () => {
  it("телефон — повністю, без правил маски поля (нуль після коду країни не губиться)", () => {
    expect(formatOrderMessage(order({ phone: "+380012345678" }), SITE)).toContain("👤 Олена · +380 01 234 56 78");
  });

  it("Нова Пошта, перевірений пункт: усі блоки формату", () => {
    expect(formatOrderMessage(order(), SITE)).toBe(
      [
        "🛒 <b>Нове замовлення № 2026-000123</b>",
        "",
        "👤 Олена · +380 67 123 45 67",
        "🚚 Нова Пошта: Запоріжжя, відділення №12",
        "",
        "<b>Товари</b>",
        "• Сухий корм для котів, 2 кг × 2 — 1 234,50 ₴",
        "",
        "<b>Разом: 1 234,50 ₴</b>",
        "",
        `<a href="${SITE}/admin/collections/orders/42">Відкрити в адмінці</a>`,
      ].join("\n"),
    );
  });

  it("Нова Пошта не перевірена — попередження під адресою", () => {
    const text = formatOrderMessage(order({ npVerified: false }), SITE);
    expect(text).toContain("🚚 Нова Пошта: Запоріжжя, відділення №12\n   ⚠️ Пункт не перевірено через НП — уточніть");
  });

  it("Нова Пошта, ручне введення — пункт як написав покупець, без попередження", () => {
    const text = formatOrderMessage(order({ npWarehouse: "№5 на Соборному", npWarehouseKind: undefined, npVerified: undefined }), SITE);
    expect(text).toContain("🚚 Нова Пошта: Запоріжжя, №5 на Соборному");
    expect(text).not.toContain("⚠️");
  });

  it("самовивіз — адреса магазину", () => {
    const text = formatOrderMessage(
      order({ deliveryMethod: "pickup", store: 2, npCity: undefined, npWarehouse: undefined, storeAddress: "бульв. Центральний, 27" }),
      SITE,
    );
    expect(text).toContain("🏬 Самовивіз: бульв. Центральний, 27");
    expect(text).not.toContain("Нова Пошта");
  });

  it("товар на вагу — у грамах; передзамовлення позначене; фасування не дублюється", () => {
    const text = formatOrderMessage(
      order({
        items: [
          item({ title: "Корм для котів на вагу", unit: "kg", quantity: 750, packLabel: null, totalKopiyky: 16425 }),
          item({ title: "Шлейка для собак, M", packLabel: "M", quantity: 1, totalKopiyky: 34900, preorder: true }),
        ],
      }),
      SITE,
    );
    expect(text).toContain("• Корм для котів на вагу — 750 г — 164,25 ₴");
    expect(text).toContain("• Шлейка для собак, M × 1 — 349 ₴ ⏳ передзамовлення");
  });

  it("коментар — якщо є, довгий обрізається", () => {
    expect(formatOrderMessage(order({ comment: "Подзвоніть після 18:00" }), SITE)).toContain("💬 Коментар: Подзвоніть після 18:00");
    expect(formatOrderMessage(order(), SITE)).not.toContain("Коментар");
    const long = formatOrderMessage(order({ comment: "а".repeat(2000) }), SITE);
    expect(long).toContain(`💬 Коментар: ${"а".repeat(COMMENT_PREVIEW_MAX)}…`);
    expect(long).not.toContain("а".repeat(COMMENT_PREVIEW_MAX + 1));
  });

  it("дані покупця екрануються", () => {
    const text = formatOrderMessage(
      order({
        customerName: "<script>alert(1)</script>",
        comment: "Tom & Jerry <b>",
        npCity: "Київ<i>",
        items: [item({ title: "Миска <big> & small", packLabel: null })],
      }),
      SITE,
    );
    expect(text).toContain("👤 &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(text).toContain("💬 Коментар: Tom &amp; Jerry &lt;b&gt;");
    expect(text).toContain("Нова Пошта: Київ&lt;i&gt;");
    expect(text).toContain("• Миска &lt;big&gt; &amp; small × 2");
    expect(text).not.toContain("<script>");
  });

  it("довгий список — обрізається до ліміту Telegram, сума повна", () => {
    const items = Array.from({ length: 50 }, (_, i) => item({ title: `Дуже довга назва товару номер ${i} `.repeat(4), packLabel: null }));
    const text = formatOrderMessage(order({ items, totalKopiyky: 50 * 123450 }), SITE);
    expect(text.length).toBeLessThanOrEqual(TELEGRAM_TEXT_LIMIT);
    expect(text).toMatch(/…і ще \d+ позиці[йяї]/);
    expect(text).toContain("<b>Разом: 61 725 ₴</b>");
    expect(text).toContain("Відкрити в адмінці");
  });
});
