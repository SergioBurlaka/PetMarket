import { beforeEach, describe, expect, it, vi } from "vitest";

import cargoResponse from "./__fixtures__/getWarehouses-cargo.json";
import branchResponse from "./__fixtures__/getWarehouses-branch.json";
import byRefResponse from "./__fixtures__/getWarehouses-by-ref.json";
import typesResponse from "./__fixtures__/getWarehouseTypes.json";
import settlementsResponse from "./__fixtures__/searchSettlements.json";

// Кеш Next підміняємо простим Map за ключем: перевіряємо, що саме потрапляє в кеш
const store = new Map<string, unknown>();
vi.mock("../cache", () => ({
  TAGS: { novaPoshta: "nova-poshta" },
  cached:
    <R>(fn: () => Promise<R>, _tags: string[], key: string) =>
    async () => {
      if (store.has(key)) return store.get(key) as R;
      const value = await fn(); // кинута помилка не кешується — як у unstable_cache
      store.set(key, value);
      return value;
    },
}));

const call = vi.fn();
vi.mock("./client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./client")>()),
  callNovaPoshta: (...args: unknown[]) => call(...args),
}));

const { NovaPoshtaError } = await import("./client");
const { findWarehouse, searchCities, searchWarehouses } = await import("./service");

const CITY = "db5c88c6-391c-11dd-90d9-001a92567626";
const CARGO_TYPE = "9a68df70-0267-42a8-bb5c-37f427e36ee4";
const unavailable = () => new NovaPoshtaError("api", "getWarehouses: To many requests");
const empty = { success: true, data: [], info: { totalCount: 0 } };

/** Відповіді getWarehouses за типом пункту; getWarehouseTypes — з фікстури */
function respond(byType: Record<string, unknown>, fallback: unknown = empty) {
  call.mockImplementation(async (_model: string, method: string, props: Record<string, string>) => {
    if (method === "getWarehouseTypes") return typesResponse;
    if (method === "searchSettlements") return settlementsResponse;
    const key = props.TypeOfWarehouseRef ?? props.Ref ?? (props.WarehouseId ? `id:${props.WarehouseId}` : "");
    const answer = byType[key] ?? (props.WarehouseId ? empty : fallback);
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

const warehouseCalls = () => call.mock.calls.filter((c) => c[1] === "getWarehouses").length;

beforeEach(() => {
  store.clear();
  call.mockReset();
});

describe("searchWarehouses", () => {
  it("відділення — запит на кожен тип (поштове, вантажне, з обмеженнями) паралельно, результат об'єднаний", async () => {
    respond({ [CARGO_TYPE]: cargoResponse }, branchResponse);
    const result = await searchWarehouses(CITY, "branch", "12");
    expect(warehouseCalls()).toBe(4); // 3 типи + точний пошук за номером
    expect(result.items[0]).toMatchObject({ number: "12", kind: "branch" }); // вантажне — як відділення
    expect(result.items.length).toBeLessThanOrEqual(50);
    expect(result.items[0]).not.toHaveProperty("cityRef");
  });

  it("total: без запиту — сума totalCount типів, з запитом — скільки знайдено", async () => {
    respond({ [CARGO_TYPE]: cargoResponse }, branchResponse);
    const all = await searchWarehouses(CITY, "branch", "");
    expect(all).toMatchObject({ partial: false, total: 1 + 5 + 5 });
    const found = await searchWarehouses(CITY, "branch", "12");
    expect(found.total).toBe(found.items.length);
  });

  it("повна непорожня відповідь кешується: варіант того ж запиту не йде в НП", async () => {
    respond({ [CARGO_TYPE]: cargoResponse }, branchResponse);
    await searchWarehouses(CITY, "branch", "12");
    await searchWarehouses(CITY, "branch", " 12 ");
    expect(warehouseCalls()).toBe(4);
  });

  it("порожній результат не кешується", async () => {
    respond({});
    expect(await searchWarehouses(CITY, "branch", "99999")).toEqual({ items: [], total: 0, partial: false });
    await searchWarehouses(CITY, "branch", "99999");
    expect(warehouseCalls()).toBe(8);
  });

  it("упав один тип — віддаємо решту без помилки, але не кешуємо", async () => {
    respond({ [CARGO_TYPE]: unavailable() }, branchResponse);
    const result = await searchWarehouses(CITY, "branch", "12");
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.partial).toBe(true);
    await searchWarehouses(CITY, "branch", "12");
    expect(warehouseCalls()).toBe(8);
  });

  it("номер: точний пошук знаходить пункт, навіть коли його тип НП не віддала (і лише потрібного виду)", async () => {
    respond({ [CARGO_TYPE]: unavailable(), "id:12": cargoResponse }, branchResponse);
    const result = await searchWarehouses(CITY, "branch", "12");
    expect(result.items[0]).toMatchObject({ number: "12", kind: "branch" });
    expect(result.partial).toBe(true);
    respond({ "id:12": cargoResponse }, empty);
    expect((await searchWarehouses(CITY, "postomat", "12")).items).toEqual([]);
  });

  it("упали всі — помилка", async () => {
    respond({}, unavailable());
    await expect(searchWarehouses(CITY, "postomat", "")).rejects.toBeInstanceOf(NovaPoshtaError);
  });

  it("упала частина, а решта порожня — помилка, а не «нічого не знайдено»", async () => {
    respond({ "f9316480-5f2d-425d-bc2c-ac7cd29decf0": unavailable() });
    await expect(searchWarehouses(CITY, "postomat", "10")).rejects.toBeInstanceOf(NovaPoshtaError);
  });
});

describe("searchCities", () => {
  it("коротший за 2 символи запит — без звернення в НП", async () => {
    respond({});
    expect(await searchCities(" з ")).toEqual([]);
    expect(call).not.toHaveBeenCalled();
  });

  it("в НП іде очищений запит, кеш — за жорсткішим ключем", async () => {
    respond({});
    await searchCities("«Запорiжжя»");
    expect(call.mock.calls[0][2]).toMatchObject({ CityName: "запоріжжя", Limit: "20" });
    await searchCities("ЗАПОРІЖЖЯ");
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("порожня відповідь не кешується", async () => {
    call.mockResolvedValue({ success: true, data: [{ TotalCount: 0, Addresses: [] }] });
    expect(await searchCities("zzqx")).toEqual([]);
    await searchCities("zzqx");
    expect(call).toHaveBeenCalledTimes(2);
  });
});

describe("findWarehouse", () => {
  // Фікстура — жива відповідь getWarehouses з фільтром Ref (НП повертає рівно цей пункт, totalCount: 1)
  const ref = byRefResponse.data[0].Ref;

  it("пункт разом із містом (Ref у будь-якому регістрі)", async () => {
    respond({ [ref]: byRefResponse });
    expect(await findWarehouse(ref.toUpperCase())).toMatchObject({ ref, number: "12", cityRef: CITY, cityName: "Запоріжжя" });
  });

  it("НП віддала інший пункт чи нічого — null", async () => {
    respond({ [ref]: byRefResponse });
    expect(await findWarehouse("00000000-0000-0000-0000-000000000000")).toBeNull();
    respond({}, byRefResponse); // фільтр проігноровано — чужий пункт не вважається знайденим
    expect(await findWarehouse("82f38f68-0eac-11e5-add9-005056887b8d")).toBeNull();
  });

  it("без кешу: кожна перевірка при оформленні — свіжий запит", async () => {
    respond({ [ref]: byRefResponse });
    await findWarehouse(ref);
    await findWarehouse(ref);
    expect(warehouseCalls()).toBe(2);
  });

  it("НП недоступна — помилка (оформлення прийме замовлення без перевірки)", async () => {
    respond({ [ref]: unavailable() });
    await expect(findWarehouse(ref)).rejects.toBeInstanceOf(NovaPoshtaError);
  });
});
