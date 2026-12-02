import { describe, expect, it } from "vitest";

import { citiesFromSettlements } from "./cities";
import branchResponse from "./__fixtures__/getWarehouses-branch.json";
import cargoResponse from "./__fixtures__/getWarehouses-cargo.json";
import postomatResponse from "./__fixtures__/getWarehouses-postomat.json";
import typesResponse from "./__fixtures__/getWarehouseTypes.json";
import settlementsResponse from "./__fixtures__/searchSettlements.json";
import { NP_REF_PATTERN, npCacheKey, npQuery } from "./query";
import {
  kindOfType,
  mergeWarehouses,
  typeRefsOfKind,
  type Warehouse,
  warehouseLabel,
  warehousesFrom,
  warehouseTypesFrom,
  withoutCity,
} from "./warehouses";

// Фікстури — збережені реальні відповіді API НП (2026-12-02), обрізані до кількох записів
const types = warehouseTypesFrom(typesResponse.data);
const ZAPORIZHZHIA = "db5c88c6-391c-11dd-90d9-001a92567626";

describe("npQuery / npCacheKey", () => {
  it("у НП — нижній регістр, один пробіл, без лапок і шуму", () => {
    expect(npQuery("  «Запоріжжя»  ")).toBe("запоріжжя");
    expect(npQuery('Кам’янське  "центр"!')).toBe("кам'янське центр");
  });

  it("латинські двійники в кириличному слові → кирилиця (НП відкидає латинську i)", () => {
    expect(npQuery("Запорiжжя")).toBe("запоріжжя");
    expect(npQuery("ATB 12")).toBe("atb 12");
  });

  it("довгий запит обрізається до 50 символів", () => {
    expect(npQuery("а".repeat(80))).toHaveLength(50);
  });

  it("ключ кешу однаковий для варіантів одного запиту", () => {
    const key = npCacheKey("київ");
    for (const variant of [" Київ ", "КИЇВ", "киів", "«Київ»", "Kиїв"]) expect(npCacheKey(variant)).toBe(key);
    expect(npCacheKey("Кам'янське")).toBe(npCacheKey("Камʼянське"));
    expect(npCacheKey("Ґорґани")).toBe(npCacheKey("горгани"));
    expect(npCacheKey("Київ")).not.toBe(npCacheKey("Київська"));
  });

  it("Ref НП — GUID", () => {
    expect(NP_REF_PATTERN.test(ZAPORIZHZHIA)).toBe(true);
    expect(NP_REF_PATTERN.test("12")).toBe(false);
  });
});

describe("citiesFromSettlements", () => {
  it("DeliveryCity, назва, область, тип; Запоріжжя першим", () => {
    const cities = citiesFromSettlements(settlementsResponse.data);
    expect(cities[0]).toEqual({ ref: ZAPORIZHZHIA, name: "Запоріжжя", area: "Запорізька", type: "м." });
    expect(cities.find((c) => c.name === "Нове Запоріжжя")).toMatchObject({ region: "Запорізький", type: "с." });
  });

  it("без відділень, зіпсовані й повтори — відкидаються", () => {
    const address = settlementsResponse.data[0].Addresses[0];
    const data = [{ Addresses: [address, address, { ...address, DeliveryCity: "x", Warehouses: 0 }, { foo: 1 }] }];
    expect(citiesFromSettlements(data)).toHaveLength(1);
    expect(citiesFromSettlements([{ nope: true }])).toEqual([]);
  });
});

describe("типи пунктів", () => {
  it("поштомат — за назвою типу, решта (вантажне, з обмеженнями) — відділення", () => {
    const byName = Object.fromEntries(types.map((t) => [t.description, kindOfType(t)]));
    expect(byName["Поштомат"]).toBe("postomat");
    expect(byName["Поштомат ПриватБанку"]).toBe("postomat");
    expect(byName["Вантажне(ий)"]).toBe("branch");
    expect(byName["Поштове(ий)"]).toBe("branch");
    expect(byName["Поштове відділення з обмеження"]).toBe("branch");
    expect(typeRefsOfKind(types, "postomat")).toHaveLength(2);
    expect(typeRefsOfKind(types, "branch")).toHaveLength(3);
  });
});

describe("warehousesFrom", () => {
  it("номер, вид, адреса без назви пункту, обмеження ваги, місто", () => {
    const [cargo] = warehousesFrom(cargoResponse.data, types);
    expect(cargo).toMatchObject({
      number: "12",
      kind: "branch",
      shortAddress: "вул. Героїв Крут, 78",
      description: "Відділення №12 (до 200 кг): вул. Героїв Крут, 78",
      maxWeightKg: 200,
      cityRef: ZAPORIZHZHIA,
      cityName: "Запоріжжя",
    });
  });

  it("обмеження ваги: на одне місце, інакше загальне; нуль — без обмеження", () => {
    const branch = warehousesFrom(branchResponse.data, types);
    expect(branch.find((w) => w.number === "51")?.maxWeightKg).toBe(10);
    const noLimit = { ...branchResponse.data[0], PlaceMaxWeightAllowed: "0", TotalMaxWeightAllowed: "0" };
    expect(warehousesFrom([noLimit], types)[0]).not.toHaveProperty("maxWeightKg");
  });

  it("поштомати «лише для мешканців», зачинені й заборонені для вибору — не показуються", () => {
    const [p] = postomatResponse.data;
    expect(warehousesFrom([p], types)).toEqual([]); // ForResidentsOfEntrance
    const open = { ...p, PostMachineType: "General" };
    expect(warehousesFrom([open], types)[0]).toMatchObject({ kind: "postomat", maxWeightKg: 20 });
    expect(warehousesFrom([{ ...open, WarehouseStatus: "Closed" }], types)).toEqual([]);
    expect(warehousesFrom([{ ...open, DenyToSelect: "1" }], types)).toEqual([]);
  });

  it("невідомий тип — відділення; зіпсований запис — відкидається", () => {
    const unknown = { ...cargoResponse.data[0], TypeOfWarehouse: "00000000-0000-0000-0000-000000000000" };
    expect(warehousesFrom([unknown, { Ref: "x" }], types)).toHaveLength(1);
    expect(warehousesFrom([unknown], types)[0].kind).toBe("branch");
  });

  it("у браузер — без міста", () => {
    const [w] = warehousesFrom(cargoResponse.data, types);
    expect(withoutCity(w)).not.toHaveProperty("cityRef");
    expect(withoutCity(w)).not.toHaveProperty("cityName");
  });
});

describe("mergeWarehouses", () => {
  const w = (number: string, ref = `r${number}`): Warehouse => ({
    ref,
    number,
    kind: "branch",
    shortAddress: "",
    description: "",
  });

  it("точний номер першим, далі номери, що з нього починаються, далі решта — за номером", () => {
    const merged = mergeWarehouses([[w("6"), w("120"), w("51")], [w("12")]], "12");
    expect(merged.map((x) => x.number)).toEqual(["12", "120", "6", "51"]);
  });

  it("без повторів і не більше ліміту", () => {
    const many = Array.from({ length: 40 }, (_, i) => w(String(i + 1)));
    const merged = mergeWarehouses([many, many.slice(0, 30), [w("100"), w("101")]], "", 50);
    expect(merged).toHaveLength(42);
    expect(mergeWarehouses([many, many.map((x) => w(x.number + "0", x.ref + "b"))], "", 50)).toHaveLength(50);
  });

  it("пошук за вулицею — просто за номером", () => {
    expect(mergeWarehouses([[w("8"), w("4")]], "соборний").map((x) => x.number)).toEqual(["4", "8"]);
  });
});

it("warehouseLabel", () => {
  expect(warehouseLabel("branch", "12")).toBe("відділення №12");
  expect(warehouseLabel("postomat", "1046")).toBe("поштомат №1046");
});
