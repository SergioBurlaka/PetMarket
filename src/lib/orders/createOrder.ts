// Оформлення замовлення з сайту — уся логіка тут, server action лише передає вхід і залежності.
// Action — публічний POST: усе, що прийшло з браузера, перевіряється, ціни — лише з бази.
// Порядок: пастка й токен форми → схема → повтор за ключем → ліміт за IP → магазин чи пункт НП → ціни → створення.

import { warehouseLabelFrom, type WarehouseKind, type WarehouseWithCity } from "../novaPoshta/warehouses";
import { maskPhone } from "../phone";
import type { RateLimiter } from "../rateLimit";
import { checkFormToken } from "./formToken";
import type { SkuOffer } from "./offers";
import { type LineChange, priceOrder } from "./pricing";
import { checkoutFieldErrors, checkoutMessages, type FieldErrors, placeOrderSchema } from "./schema";

/** Що бачить покупець на сторінці подяки — без складу замовлення й без повного телефону */
export type OrderSummary = {
  orderNumber: string;
  phoneMasked: string;
  deliveryMethod: "pickup" | "nova_poshta";
  npCity: string | null;
  npWarehouse: string | null;
  /** «відділення №12» / «поштомат №1046» — якщо пункт вибрано з підказок НП */
  npPoint: string | null;
  storeAddress: string | null;
};

export type PlaceOrderResult =
  | { status: "ok"; order: OrderSummary }
  | { status: "invalid"; fieldErrors: FieldErrors }
  /** Ціни, наявність у продажу чи правила ваги змінились — замовлення НЕ створене */
  | { status: "cart_changed"; changes: LineChange[] }
  /**
   * rejected — фільтр спаму чи зіпсований запит (покупцю — загальна помилка);
   * expired — сторінка відкрита понад добу, треба оновити (токен форми застарів)
   */
  | { status: "error"; reason: "rejected" | "rate_limited" | "expired" | "server" };

/** Збережене замовлення — для повтору запиту з тим самим ключем */
export type StoredOrder = {
  orderNumber: string;
  phone: string;
  deliveryMethod: "pickup" | "nova_poshta";
  npCity: string | null;
  npWarehouse: string | null;
  npWarehouseKind: WarehouseKind | null;
  storeAddress: string | null;
};

/** Дані для колекції orders */
export type OrderDraft = {
  status: "new";
  source: "site";
  checkoutKey: string;
  customerName: string;
  phone: string;
  items: {
    product: number;
    title: string;
    sku: string;
    unit: "piece" | "kg";
    quantity: number;
    priceKopiyky: number;
    totalKopiyky: number;
    packLabel: string | null;
    preorder: boolean;
  }[];
  totalKopiyky: number;
  deliveryMethod: "pickup" | "nova_poshta";
  store?: number;
  npCity?: string;
  npWarehouse?: string;
  npCityRef?: string;
  npWarehouseRef?: string;
  npWarehouseKind?: WarehouseKind;
  /** true — пункт перевірено через НП; false — НП не відповіла, менеджер перевірить; нема — ручне введення */
  npVerified?: boolean;
  comment?: string;
};

/** Щойно створене замовлення — для сповіщення менеджера (повний склад, телефон і id для посилання в адмінку) */
export type CreatedOrder = OrderDraft & { id: number; orderNumber: string; storeAddress: string | null };

export type SpamReason = "honeypot" | "bad_token" | "too_fast" | "expired" | "rate_limit" | "bad_request";

/** Скільки разів повторити вставку, якщо номер замовлення зайняв паралельний запит (хук видасть наступний) */
const INSERT_ATTEMPTS = 3;

export type CreateOrderDeps = {
  /** Секрет підпису токена форми */
  secret: string;
  rateLimiter: RateLimiter;
  findOffers: (skus: string[]) => Promise<Map<string, SkuOffer>>;
  findStoreAddress: (id: number) => Promise<string | null>;
  /** Пункт НП за Ref з містом; null — НП такого не знає; кидає помилку — НП недоступна */
  findNpWarehouse: (ref: string) => Promise<WarehouseWithCity | null>;
  findOrderByKey: (key: string) => Promise<StoredOrder | null>;
  /** Кидає помилку, якщо замовлення з таким ключем уже є (unique-індекс) */
  insertOrder: (draft: OrderDraft) => Promise<{ id: number; orderNumber: string }>;
  /**
   * Викликається рівно раз — лише для нового замовлення, одразу після вставки (не для повтору з тим
   * самим ключем і не для гонки). Має не блокувати відповідь; помилка не змінює результат оформлення.
   */
  onCreated: (order: CreatedOrder) => void | Promise<void>;
  /** Лог спрацювань фільтра — без персональних даних, лише причина */
  logRejected: (reason: SpamReason) => void;
  logError: (error: unknown) => void;
};

export type RequestContext = { ip: string; now: number };

const summaryOf = (order: StoredOrder): OrderSummary => ({
  orderNumber: order.orderNumber,
  phoneMasked: maskPhone(order.phone),
  deliveryMethod: order.deliveryMethod,
  npCity: order.npCity,
  npWarehouse: order.npWarehouse,
  npPoint: warehouseLabelFrom(order.npWarehouseKind, order.npWarehouse),
  storeAddress: order.storeAddress,
});

const textField = (input: unknown, key: string): string | null => {
  const value = (input as Record<string, unknown> | null)?.[key];
  return typeof value === "string" ? value : null;
};

export async function createOrder(input: unknown, ctx: RequestContext, deps: CreateOrderDeps): Promise<PlaceOrderResult> {
  // Замовлення вже в базі: збій сповіщення лише логуємо, покупець бачить «Дякуємо»
  const notifyCreated = async (order: CreatedOrder) => {
    try {
      await deps.onCreated(order);
    } catch (error) {
      deps.logError(error);
    }
  };

  const reject = (reason: SpamReason): PlaceOrderResult => {
    deps.logRejected(reason);
    const shown = reason === "rate_limit" ? "rate_limited" : reason === "expired" ? "expired" : "rejected";
    return { status: "error", reason: shown };
  };

  // 1. Пастка й час заповнення — до будь-якої іншої роботи
  if (textField(input, "extraNote")) return reject("honeypot");
  const tokenCheck = checkFormToken(textField(input, "formToken") ?? "", deps.secret, ctx.now);
  if (tokenCheck !== "ok") return reject(tokenCheck);

  // 2. Повна перевірка запиту
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = checkoutFieldErrors((input as { form?: unknown } | null)?.form);
    // Помилки лише у формі — показуємо біля полів; інше (позиції, ключ) браузер сам не надішле
    const onlyForm = parsed.error.issues.every((i) => i.path[0] === "form");
    return onlyForm && Object.keys(fieldErrors).length > 0 ? { status: "invalid", fieldErrors } : reject("bad_request");
  }
  const request = parsed.data;

  try {
    // 3. Повтор (подвійний клік, повтор після збою мережі) — те саме замовлення, без дубля і без ліміту
    const existing = await deps.findOrderByKey(request.idempotencyKey);
    if (existing) return { status: "ok", order: summaryOf(existing) };

    // 4. Ліміт за IP
    if (!(await deps.rateLimiter.hit(ctx.ip, ctx.now)).allowed) return reject("rate_limit");

    const { form } = request;

    // 5. Магазин самовивозу має існувати
    let storeAddress: string | null = null;
    if (form.deliveryMethod === "pickup") {
      storeAddress = await deps.findStoreAddress(Number(form.storeId));
      if (!storeAddress) return { status: "invalid", fieldErrors: { storeId: checkoutMessages.storeId } };
    }

    // 5б. Пункт НП з підказок: існує й належить вибраному місту. Назви — з відповіді НП, не з форми
    // (форму можна підмінити). НП не відповідає — приймаємо з назвами з форми, менеджер перевірить.
    let np: Pick<OrderDraft, "npCity" | "npWarehouse" | "npCityRef" | "npWarehouseRef" | "npWarehouseKind" | "npVerified"> = {};
    if (form.deliveryMethod === "nova_poshta") {
      np = { npCity: form.npCity, npWarehouse: form.npWarehouse };
      if (form.npWarehouseRef && form.npWarehouseKind) {
        const refs = { npCityRef: form.npCityRef, npWarehouseRef: form.npWarehouseRef };
        let found: WarehouseWithCity | null | undefined;
        try {
          found = await deps.findNpWarehouse(form.npWarehouseRef);
        } catch (error) {
          deps.logError(error);
        }
        if (found === undefined) {
          np = { ...np, ...refs, npWarehouseKind: form.npWarehouseKind, npVerified: false };
        } else if (!found || found.cityRef.toLowerCase() !== form.npCityRef) {
          return { status: "invalid", fieldErrors: { npWarehouse: checkoutMessages.npWarehouseInvalid } };
        } else {
          np = { ...refs, npCity: found.cityName, npWarehouse: found.description, npWarehouseKind: found.kind, npVerified: true };
        }
      }
    }

    // 6. Ціни з бази. Будь-яка розбіжність з тим, що бачив покупець, — замовлення не створюємо
    const offers = await deps.findOffers(request.lines.map((l) => l.sku));
    const priced = priceOrder(request.lines, offers);
    if (priced.changes.length > 0 || priced.totalKopiyky !== request.seenTotalKopiyky) {
      return { status: "cart_changed", changes: priced.changes };
    }

    // 7. Створення. Залишок не списується — лише позначка preorder
    const draft: OrderDraft = {
      status: "new",
      source: "site",
      checkoutKey: request.idempotencyKey,
      customerName: form.name,
      phone: form.phone,
      items: priced.lines.map(({ offer, amount, totalKopiyky, preorder }) => ({
        product: Number(offer.productId),
        title: offer.title,
        sku: offer.sku,
        unit: offer.unit,
        quantity: amount,
        priceKopiyky: offer.priceKopiyky,
        totalKopiyky,
        packLabel: offer.packLabel,
        preorder,
      })),
      totalKopiyky: priced.totalKopiyky,
      deliveryMethod: form.deliveryMethod,
      ...(form.deliveryMethod === "pickup" ? { store: Number(form.storeId) } : np),
      ...(form.comment ? { comment: form.comment } : {}),
    };

    const stored: StoredOrder = {
      orderNumber: "",
      phone: form.phone,
      deliveryMethod: form.deliveryMethod,
      npCity: draft.npCity ?? null,
      npWarehouse: draft.npWarehouse ?? null,
      npWarehouseKind: draft.npWarehouseKind ?? null,
      storeAddress,
    };

    for (let attempt = 1; ; attempt++) {
      try {
        const { id, orderNumber } = await deps.insertOrder(draft);
        await notifyCreated({ ...draft, id, orderNumber, storeAddress });
        return { status: "ok", order: summaryOf({ ...stored, orderNumber }) };
      } catch (error) {
        // Два запити з одним ключем упритул: другий падає на unique-індексі ключа — віддаємо перше замовлення
        const raced = await deps.findOrderByKey(request.idempotencyKey);
        if (raced) return { status: "ok", order: summaryOf(raced) };
        // Інакше найчастіше це зайнятий номер (два різні замовлення одночасно) — пробуємо ще раз
        if (attempt >= INSERT_ATTEMPTS) throw error;
      }
    }
  } catch (error) {
    deps.logError(error);
    return { status: "error", reason: "server" };
  }
}
