import { describe, expect, it } from "vitest";

import { slugify } from "./slugify";

describe("slugify", () => {
  it("транслітерує назву товару", () => {
    expect(slugify("Сухий корм для дорослих котів")).toBe("sukhyi-korm-dlia-doroslykh-kotiv");
  });

  it("передає є, ї, й, ю, я інакше на початку слова", () => {
    expect(slugify("Юрій")).toBe("yurii");
    expect(slugify("Їжак")).toBe("yizhak");
    expect(slugify("Єнакієве")).toBe("yenakiieve");
    expect(slugify("Яблуко")).toBe("yabluko");
    expect(slugify("Йорк")).toBe("york");
  });

  it("пише «зг» як zgh", () => {
    expect(slugify("Згорани")).toBe("zghorany");
  });

  it("викидає м'який знак і апостроф", () => {
    expect(slugify("М'які будиночки")).toBe("miaki-budynochky");
    expect(slugify("М’які будиночки")).toBe("miaki-budynochky");
    expect(slugify("Сіль")).toBe("sil");
  });

  it("лишає латиницю й цифри, решту символів робить роздільниками", () => {
    expect(slugify("Клуб 4 Лапи")).toBe("klub-4-lapy");
    expect(slugify("Мяу!")).toBe("miau");
    expect(slugify("Royal Canin")).toBe("royal-canin");
    expect(slugify("Корм, 2 кг (акція)")).toBe("korm-2-kh-aktsiia");
  });

  it("не лишає подвійних і крайніх дефісів", () => {
    expect(slugify("  Іграшки — для котів  ")).toBe("ihrashky-dlia-kotiv");
    expect(slugify("---")).toBe("");
  });
});
