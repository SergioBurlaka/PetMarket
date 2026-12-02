// Кошик у браузері: чиста логіка без React і localStorage (їх — у ./store.ts).
// Ціни тут — лише для показу в шапці; сервер при оформленні перераховує все за sku (завдання 05).

import { normalizeGrams, weightTotalKopiyky } from "../weight";

/** Найбільша кількість штук однієї позиції */
export const MAX_QUANTITY = 99;

type ItemBase = {
  /** Ключ позиції: артикул фасування або товару */
  sku: string;
  productId: string;
  slug: string;
  title: string;
  /** Назва фасування («2 кг»); null — товар без фасувань */
  packLabel: string | null;
  /** URL мініатюри; null — плейсхолдер */
  image: string | null;
  /** Ціна на момент додавання, коп.: за штуку або за 1 кг (лише для показу) */
  priceKopiyky: number;
  /** Товару не було в наявності — менеджер уточнить строк (завдання 05) */
  preorder: boolean;
};

export type PieceItem = ItemBase & { unit: "piece"; quantity: number };

export type WeightItem = ItemBase & { unit: "kg"; grams: number; minGrams: number; stepGrams: number };

export type CartItem = PieceItem | WeightItem;

export type Cart = { items: CartItem[] };

export const EMPTY_CART: Cart = { items: [] };

const clampQuantity = (n: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(n)));

/** Кількість або вага в межах правил позиції */
function withAmount(item: CartItem, amount: number): CartItem {
  return item.unit === "kg"
    ? { ...item, grams: normalizeGrams(amount, item) }
    : { ...item, quantity: clampQuantity(amount) };
}

const amountOf = (item: CartItem) => (item.unit === "kg" ? item.grams : item.quantity);

/**
 * Додати позицію. Така сама (той самий sku) вже є — кількість / вага сумуються в тих самих межах,
 * решта полів (ціна, назва, фото) оновлюється до свіжих.
 */
export function addItem(cart: Cart, item: CartItem): Cart {
  const existing = cart.items.find((i) => i.sku === item.sku);
  if (!existing || existing.unit !== item.unit) {
    return { items: [...cart.items.filter((i) => i.sku !== item.sku), withAmount(item, amountOf(item))] };
  }
  const merged = withAmount({ ...item, preorder: existing.preorder || item.preorder }, amountOf(existing) + amountOf(item));
  return { items: cart.items.map((i) => (i.sku === item.sku ? merged : i)) };
}

export function removeItem(cart: Cart, sku: string): Cart {
  return { items: cart.items.filter((i) => i.sku !== sku) };
}

/** Нова кількість (шт) або вага (г); 0 і менше — позиція видаляється */
export function setQuantity(cart: Cart, sku: string, amount: number): Cart {
  if (!(amount > 0)) return removeItem(cart, sku);
  return { items: cart.items.map((i) => (i.sku === sku ? withAmount(i, amount) : i)) };
}

/** Кількість позицій (лічильник у шапці): 2 пачки одного корму — одна позиція */
export const cartCount = (cart: Cart): number => cart.items.length;

export function lineTotalKopiyky(item: CartItem): number {
  return item.unit === "kg" ? weightTotalKopiyky(item.priceKopiyky, item.grams) : item.priceKopiyky * item.quantity;
}

export const cartSubtotalKopiyky = (cart: Cart): number =>
  cart.items.reduce((sum, item) => sum + lineTotalKopiyky(item), 0);

// --- Читання зі сховища: дані могли зіпсувати руками чи старою версією сайту ---

const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isNonNegativeInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isPositiveInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;

function parseItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!isText(r.sku) || !isText(r.productId) || !isText(r.title) || !isNonNegativeInt(r.priceKopiyky)) return null;
  const base: ItemBase = {
    sku: r.sku,
    productId: r.productId,
    slug: typeof r.slug === "string" ? r.slug : "",
    title: r.title,
    packLabel: isText(r.packLabel) ? r.packLabel : null,
    image: isText(r.image) ? r.image : null,
    priceKopiyky: r.priceKopiyky,
    preorder: r.preorder === true,
  };
  if (r.unit === "kg") {
    if (!isPositiveInt(r.grams) || !isPositiveInt(r.minGrams) || !isPositiveInt(r.stepGrams)) return null;
    return withAmount({ ...base, unit: "kg", grams: r.grams, minGrams: r.minGrams, stepGrams: r.stepGrams }, r.grams);
  }
  if (r.unit === "piece" && isPositiveInt(r.quantity)) return withAmount({ ...base, unit: "piece", quantity: r.quantity }, r.quantity);
  return null;
}

/** Кошик із рядка сховища. Пошкоджений JSON — порожній кошик; зіпсовані позиції відкидаються. */
export function parseCart(json: string | null): Cart {
  if (!json) return EMPTY_CART;
  try {
    const data: unknown = JSON.parse(json);
    const items = (data as { items?: unknown })?.items;
    if (!Array.isArray(items)) return EMPTY_CART;
    const parsed = items.flatMap((i) => parseItem(i) ?? []);
    // Дублікати sku (зіпсоване сховище) зливаються так само, як при додаванні
    return parsed.reduce<Cart>((cart, item) => addItem(cart, item), EMPTY_CART);
  } catch {
    return EMPTY_CART;
  }
}

export const serializeCart = (cart: Cart): string => JSON.stringify(cart);

// --- Синхронізація з сервером: ціни в кошику — лише для показу, істина — у базі ---

/** Актуальний стан артикула з сервера (структурно — CartQuoteLine з src/lib/orders/offers.ts) */
export type QuoteLine =
  | {
      sku: string;
      status: "ok";
      productId: string;
      slug: string;
      title: string;
      packLabel: string | null;
      image: string | null;
      unit: "piece" | "kg";
      priceKopiyky: number;
      inStock: boolean;
      minGrams: number;
      stepGrams: number;
    }
  | { sku: string; status: "unavailable" };

export type QuoteResult = {
  cart: Cart;
  /** sku → ціна, що була в кошику до оновлення */
  priceChanged: Map<string, number>;
  /** Немає в продажу: не рахуються в суму, блокують оформлення */
  unavailable: Set<string>;
};

/**
 * Оновити кошик даними з сервера: ціна, назва, фото, фасування, «під замовлення», правила ваги
 * (вага переокруглюється під новий крок). Одиниця товару змінилась (штуки ↔ вага) — позиція «немає в продажу»:
 * її треба видалити й додати заново зі сторінки товару.
 */
export function applyQuote(cart: Cart, quote: QuoteLine[]): QuoteResult {
  const bySku = new Map(quote.map((q) => [q.sku, q]));
  const priceChanged = new Map<string, number>();
  const unavailable = new Set<string>();

  const items = cart.items.map((item): CartItem => {
    const q = bySku.get(item.sku);
    if (!q) return item;
    if (q.status === "unavailable" || q.unit !== item.unit) {
      unavailable.add(item.sku);
      return item;
    }
    if (q.priceKopiyky !== item.priceKopiyky) priceChanged.set(item.sku, item.priceKopiyky);
    const fresh = {
      productId: q.productId,
      slug: q.slug,
      title: q.title,
      packLabel: q.packLabel,
      image: q.image,
      priceKopiyky: q.priceKopiyky,
      preorder: !q.inStock,
    };
    return item.unit === "kg"
      ? withAmount({ ...item, ...fresh, minGrams: q.minGrams, stepGrams: q.stepGrams }, item.grams)
      : { ...item, ...fresh };
  });

  return { cart: { items }, priceChanged, unavailable };
}

/** Позиції для оформлення: лише sku, кількість (шт / г) і ціна, яку бачив покупець */
export const orderLines = (cart: Cart) =>
  cart.items.map((i) => ({ sku: i.sku, amount: amountOf(i), seenPriceKopiyky: i.priceKopiyky }));

/** Зміни, з якими сервер відмовив в оформленні (структурно — LineChange з src/lib/orders/pricing.ts) */
export type ServerLineChange =
  | { sku: string; change: "price"; oldPriceKopiyky: number; newPriceKopiyky: number }
  | { sku: string; change: "unavailable" }
  | { sku: string; change: "amount"; amount: number; minGrams: number; stepGrams: number };

/**
 * Застосувати нові ціни й виправлені кількості від сервера; «немає в продажу» лишається — його видаляє покупець.
 * Для ваги разом із кількістю беруться чинні правила (мінімум, крок): інакше кошик переокруглив би
 * виправлену сервером вагу за старими правилами і сервер знову відповів би «кошик змінився».
 */
export function applyServerChanges(cart: Cart, changes: ServerLineChange[]): Cart {
  return changes.reduce<Cart>((c, ch) => {
    if (ch.change === "unavailable") return c;
    return {
      items: c.items.map((i): CartItem => {
        if (i.sku !== ch.sku) return i;
        if (ch.change === "price") return { ...i, priceKopiyky: ch.newPriceKopiyky };
        return i.unit === "kg"
          ? withAmount({ ...i, minGrams: ch.minGrams, stepGrams: ch.stepGrams }, ch.amount)
          : withAmount(i, ch.amount);
      }),
    };
  }, cart);
}
