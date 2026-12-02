import { describe, expect, it } from "vitest";

import { parseCitiesParams, parseWarehousesParams } from "./params";

const params = (query: string) => new URLSearchParams(query);
const REF = "db5c88c6-391c-11dd-90d9-001a92567626";

describe("parseCitiesParams", () => {
  it("від 2 до 50 символів", () => {
    expect(parseCitiesParams(params("q=за"))).toEqual({ q: "за" });
    expect(parseCitiesParams(params("q=з"))).toBeNull();
    expect(parseCitiesParams(params(`q=${"а".repeat(51)}`))).toBeNull();
    expect(parseCitiesParams(params(""))).toBeNull();
  });

  it("шум і пробіли не рахуються за символи", () => {
    expect(parseCitiesParams(params("q=%20!!%20"))).toBeNull();
  });
});

describe("parseWarehousesParams", () => {
  it("місто, вид і необов'язковий запит", () => {
    expect(parseWarehousesParams(params(`cityRef=${REF}&kind=branch&q=12`))).toEqual({ cityRef: REF, kind: "branch", q: "12" });
    expect(parseWarehousesParams(params(`cityRef=${REF.toUpperCase()}&kind=postomat`))).toEqual({
      cityRef: REF,
      kind: "postomat",
      q: "",
    });
  });

  it("невідомий вид, не GUID чи довгий запит — null", () => {
    expect(parseWarehousesParams(params(`cityRef=${REF}&kind=courier`))).toBeNull();
    expect(parseWarehousesParams(params("cityRef=1&kind=branch"))).toBeNull();
    expect(parseWarehousesParams(params(`kind=branch`))).toBeNull();
    expect(parseWarehousesParams(params(`cityRef=${REF}&kind=branch&q=${"1".repeat(51)}`))).toBeNull();
  });
});
