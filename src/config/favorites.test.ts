import { describe, expect, it } from "vitest";

import { removedNotice } from "./favorites";

describe("removedNotice", () => {
  it("однина, кілька, багато", () => {
    expect(removedNotice(1)).toBe("1 товар більше не продається, ми прибрали його зі списку.");
    expect(removedNotice(3)).toBe("3 товари більше не продаються, ми прибрали їх зі списку.");
    expect(removedNotice(5)).toBe("5 товарів більше не продаються, ми прибрали їх зі списку.");
    expect(removedNotice(21)).toBe("21 товар більше не продається, ми прибрали його зі списку.");
  });
});
