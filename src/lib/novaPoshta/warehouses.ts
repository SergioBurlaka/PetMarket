// Відділення й поштомати НП: Address.getWarehouseTypes / getWarehouses → Warehouse. Чистий розбір і сортування.

import { z } from "zod";

export type WarehouseKind = "branch" | "postomat";

export const WAREHOUSE_KINDS: readonly WarehouseKind[] = ["branch", "postomat"];

export type Warehouse = {
  ref: string;
  /** Номер пункту в місті: «12» */
  number: string;
  kind: WarehouseKind;
  /** Адреса без назви пункту: «вул. Героїв Крут, 78» */
  shortAddress: string;
  /** Повна назва від НП: «Відділення №12 (до 200 кг): вул. Героїв Крут, 78» */
  description: string;
  /** Найбільша вага посилки, кг — якщо НП її вказує */
  maxWeightKg?: number;
};

/** Пункт разом із містом — для перевірки на сервері, що він належить вибраному місту */
export type WarehouseWithCity = Warehouse & { cityRef: string; cityName: string };

/** Скільки пунктів просити в НП на один тип і скільки віддавати в браузер разом */
export const WAREHOUSE_SEARCH_LIMIT = 50;

export type WarehouseType = { ref: string; description: string };

const typeSchema = z.object({ Ref: z.string().min(1), Description: z.string() });

export function warehouseTypesFrom(data: unknown[]): WarehouseType[] {
  return data.flatMap((raw) => {
    const t = typeSchema.safeParse(raw);
    return t.success ? [{ ref: t.data.Ref, description: t.data.Description }] : [];
  });
}

/**
 * Вид пункту за назвою типу з довідника НП (GUID-и не зашиваємо — НП може їх додавати):
 * «Поштомат», «Поштомат ПриватБанку» — поштомат; решта (поштове, вантажне, пункт з обмеженнями) — відділення.
 */
export const kindOfType = (type: WarehouseType): WarehouseKind => (/поштомат/i.test(type.description) ? "postomat" : "branch");

/** Ref-и типів, що належать виду пункту */
export const typeRefsOfKind = (types: WarehouseType[], kind: WarehouseKind): string[] =>
  types.filter((t) => kindOfType(t) === kind).map((t) => t.ref);

const warehouseSchema = z.object({
  Ref: z.string().min(1),
  Number: z.string().min(1),
  Description: z.string().min(1),
  ShortAddress: z.string(),
  TypeOfWarehouse: z.string(),
  CityRef: z.string().min(1),
  CityDescription: z.string(),
  PlaceMaxWeightAllowed: z.string().optional(),
  TotalMaxWeightAllowed: z.string().optional(),
  WarehouseStatus: z.string().optional(),
  DenyToSelect: z.string().optional(),
});

type RawWarehouse = z.output<typeof warehouseSchema>;

/**
 * Пункт, куди можна відправити посилку: працює й не заборонений для вибору. Поштомати «лише для мешканців»
 * лишаються (їх більшість у великих містах, а мешканцю саме такий і потрібен) — обмеження видно в назві.
 */
const isSelectable = (w: RawWarehouse) => (w.WarehouseStatus ?? "Working") === "Working" && w.DenyToSelect !== "1";

/** Обмеження ваги: на одне місце, інакше загальне; «0» у НП — обмеження нема */
function maxWeightKg(w: RawWarehouse): number | undefined {
  for (const value of [w.PlaceMaxWeightAllowed, w.TotalMaxWeightAllowed]) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return undefined;
}

/** «Відділення №12 (до 200 кг): вул. Героїв Крут, 78» → «вул. Героїв Крут, 78»; без двокрапки — ShortAddress без міста */
function addressOf(w: RawWarehouse): string {
  const colon = w.Description.indexOf(": ");
  if (colon >= 0) return w.Description.slice(colon + 2).trim();
  const prefix = `${w.CityDescription}, `;
  return w.ShortAddress.startsWith(prefix) ? w.ShortAddress.slice(prefix.length) : w.ShortAddress;
}

function toWarehouse(w: RawWarehouse, kindByType: Map<string, WarehouseKind>): WarehouseWithCity {
  const weight = maxWeightKg(w);
  return {
    ref: w.Ref,
    number: w.Number,
    // Тип, якого нема в довіднику, — відділення (так само, як вантажні й поштові)
    kind: kindByType.get(w.TypeOfWarehouse) ?? "branch",
    shortAddress: addressOf(w),
    description: w.Description,
    ...(weight ? { maxWeightKg: weight } : {}),
    cityRef: w.CityRef,
    cityName: w.CityDescription,
  };
}

/** Записи data відповіді getWarehouses → пункти, придатні для вибору (зіпсовані відкидаються) */
export function warehousesFrom(data: unknown[], types: WarehouseType[]): WarehouseWithCity[] {
  const kindByType = new Map(types.map((t) => [t.ref, kindOfType(t)]));
  return data.flatMap((raw) => {
    const w = warehouseSchema.safeParse(raw);
    return w.success && isSelectable(w.data) ? [toWarehouse(w.data, kindByType)] : [];
  });
}

/** Для браузера: без міста (його покупець уже вибрав) */
export const withoutCity = (w: WarehouseWithCity): Warehouse => ({
  ref: w.ref,
  number: w.number,
  kind: w.kind,
  shortAddress: w.shortAddress,
  description: w.description,
  ...(w.maxWeightKg ? { maxWeightKg: w.maxWeightKg } : {}),
});

/**
 * Об'єднати результати кількох типів пунктів: без повторів, спершу точний збіг номера з запитом,
 * потім номери, що з нього починаються, далі решта (збіг за вулицею) — усе за номером; не більше limit.
 */
export function mergeWarehouses<W extends Warehouse>(lists: W[][], query: string, limit = WAREHOUSE_SEARCH_LIMIT): W[] {
  const digits = /^\d+$/.test(query.trim()) ? query.trim() : "";
  const rank = (w: W) => (!digits ? 0 : w.number === digits ? 0 : w.number.startsWith(digits) ? 1 : 2);
  const byRef = new Map<string, W>();
  for (const w of lists.flat()) if (!byRef.has(w.ref)) byRef.set(w.ref, w);
  return [...byRef.values()]
    .sort((a, b) => rank(a) - rank(b) || Number(a.number) - Number(b.number) || a.number.localeCompare(b.number))
    .slice(0, limit);
}

/** «відділення №12» / «поштомат №1046» — для сторінки подяки */
export const warehouseLabel = (kind: WarehouseKind, number: string): string =>
  `${kind === "postomat" ? "поштомат" : "відділення"} №${number}`;

/** Те саме з назви пункту від НП («Відділення №12 (до 200 кг): …»); немає виду чи номера — null */
export function warehouseLabelFrom(kind: WarehouseKind | null | undefined, description: string | null | undefined): string | null {
  const number = description?.match(/№\s*(\d+)/)?.[1];
  return kind && number ? warehouseLabel(kind, number) : null;
}
