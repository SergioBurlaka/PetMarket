// Пошук у НП з кешем — для проксі /np/*; перевірка пункту при оформленні — без кешу (findWarehouse).
// Кешуються лише повні непорожні відповіді: порожній результат, помилка чи частковий збій НП
// не кешуються — інакше бот заповнив би кеш сміттям, а тимчасовий збій «застряг» би на добу.
// Обмеження unstable_cache: після строку запис віддається застарілим, поки фонове оновлення не вдасться,
// тож результат, що став порожнім, живе до наступної непорожньої відповіді (для підказок це прийнятно).
// Ключ кешу — лише нормалізовані параметри (npCacheKey), тож варіанти одного запиту ділять запис.

import { cached, TAGS } from "../cache";
import { callNovaPoshta, NovaPoshtaError, totalCountOf } from "./client";
import { CITY_SEARCH_LIMIT, citiesFromSettlements, type City } from "./cities";
import { NP_CITY_QUERY_MIN, npCacheKey, npQuery } from "./query";
import {
  mergeWarehouses,
  typeRefsOfKind,
  type Warehouse,
  WAREHOUSE_SEARCH_LIMIT,
  type WarehouseKind,
  type WarehouseType,
  type WarehouseWithCity,
  warehousesFrom,
  warehouseTypesFrom,
  withoutCity,
} from "./warehouses";

const HOUR = 3600;
const CITIES_TTL = 24 * HOUR;
const WAREHOUSES_TTL = 12 * HOUR;
const TYPES_TTL = 7 * 24 * HOUR;

/** Результат, який не кладемо в кеш, але віддаємо (порожній або неповний) */
class Uncached<T> extends Error {
  constructor(readonly value: T) {
    super("uncached");
  }
}

/** Виконати fn через кеш; Uncached — віддати значення без запису в кеш */
async function cachedUnlessUncached<T>(key: string, ttl: number, fn: () => Promise<T>): Promise<T> {
  try {
    return await cached(fn, [TAGS.novaPoshta], key, { revalidateSeconds: ttl })();
  } catch (error) {
    if (error instanceof Uncached) return error.value as T;
    throw error;
  }
}

const getWarehouseTypes = (): Promise<WarehouseType[]> =>
  cachedUnlessUncached("np:types", TYPES_TTL, async () => {
    const { data } = await callNovaPoshta("Address", "getWarehouseTypes", {});
    const types = warehouseTypesFrom(data);
    // Без довідника типів не відрізнити поштомат від відділення — краще ручні поля, ніж хибний список
    if (types.length === 0) throw new NovaPoshtaError("format", "getWarehouseTypes: порожній довідник");
    return types;
  });

/** Населені пункти з відділеннями НП; запит коротший за 2 символи — порожньо без звернення до НП */
export async function searchCities(raw: string): Promise<City[]> {
  const query = npQuery(raw);
  if (query.length < NP_CITY_QUERY_MIN) return [];
  return cachedUnlessUncached(`np:cities:${npCacheKey(raw)}`, CITIES_TTL, async () => {
    const { data } = await callNovaPoshta("Address", "searchSettlements", {
      CityName: query,
      Limit: String(CITY_SEARCH_LIMIT),
      Page: "1",
    });
    const cities = citiesFromSettlements(data);
    if (cities.length === 0) throw new Uncached(cities);
    return cities;
  });
}

export type WarehouseSearch = {
  items: Warehouse[];
  /**
   * Без запиту — скільки пунктів цього виду в місті (totalCount НП, для «показати всі при фокусі»);
   * з запитом — скільки знайдено (totalCount НП з FindByString по типах неточний)
   */
  total: number;
  /** Частина типів пунктів не відповіла — список може бути неповним (не кешується) */
  partial: boolean;
};

/**
 * Відділення або поштомати міста за номером чи вулицею (порожній запит — усі, перші 50).
 * Вид пункту — кілька типів НП: запит на кожен паралельно, результати об'єднані й відсортовані.
 * Упав один із запитів — віддаємо решту без кешу (якщо в ній щось є); інакше — помилка (браузер покаже ручні поля).
 */
export async function searchWarehouses(cityRef: string, kind: WarehouseKind, raw: string): Promise<WarehouseSearch> {
  const query = npQuery(raw);
  const types = await getWarehouseTypes();
  const typeRefs = typeRefsOfKind(types, kind);
  if (typeRefs.length === 0) return { items: [], total: 0, partial: false };

  return cachedUnlessUncached(`np:warehouses:${cityRef}:${kind}:${npCacheKey(raw)}`, WAREHOUSES_TTL, async () => {
    // Запит — номер: паралельно ще й точний пошук за номером (WarehouseId — легкий запит, одна відповідь).
    // Великі запити за типами НП інколи не встигає віддати, а свій номер покупець має знайти й тоді
    const exactRequest = /^\d{1,6}$/.test(query)
      ? callNovaPoshta("Address", "getWarehouses", { CityRef: cityRef, WarehouseId: query, Limit: "1", Page: "1" }).catch(() => null)
      : Promise.resolve(null);
    const results = await Promise.allSettled(
      typeRefs.map((typeRef) =>
        callNovaPoshta("Address", "getWarehouses", {
          CityRef: cityRef,
          TypeOfWarehouseRef: typeRef,
          ...(query ? { FindByString: query } : {}),
          Limit: String(WAREHOUSE_SEARCH_LIMIT),
          Page: "1",
        }),
      ),
    );
    const exact = await exactRequest;
    const ok = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");

    const exactItems = exact ? warehousesFrom(exact.data, types).filter((w) => w.kind === kind).map(withoutCity) : [];
    const items = mergeWarehouses(
      [exactItems, ...ok.map((env) => warehousesFrom(env.data, types).map(withoutCity))],
      query,
    );
    // Упали всі — або впала частина, а решта порожня: «нічого не знайдено» було б неправдою (головний тип
    // міг не відповісти), тож це недоступність — браузер покаже ручні поля
    if (failed && items.length === 0) throw failed.reason;

    const total = query ? items.length : ok.reduce((sum, env) => sum + (totalCountOf(env.info) ?? env.data.length), 0);
    const result = { items, total, partial: Boolean(failed) };
    if (failed || items.length === 0) throw new Uncached(result);
    return result;
  });
}

/**
 * Пункт за Ref разом із містом — для перевірки при оформленні; null — НП такого пункту не знає
 * (або він зачинений / недоступний для вибору). Без кешу: оформлень мало, а закешоване «знайдено»
 * пережило б закриття пункту (Next віддає застарілий запис, поки фонове оновлення падає).
 */
export async function findWarehouse(rawRef: string): Promise<WarehouseWithCity | null> {
  const ref = rawRef.toLowerCase();
  const types = await getWarehouseTypes();
  const { data } = await callNovaPoshta("Address", "getWarehouses", { Ref: ref, Limit: "1", Page: "1" });
  // Порівнюємо Ref: якби НП проігнорувала фільтр і віддала інший пункт, це не має стати «знайдено»
  return warehousesFrom(data, types).find((w) => w.ref.toLowerCase() === ref) ?? null;
}
