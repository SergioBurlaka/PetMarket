import { describe, expect, it } from "vitest";

import { CLOSED_ROBOTS, indexingEnabled, pageRobots } from "./indexing";

describe("indexingEnabled", () => {
  it("on — увімкнено, без урахування регістру й пробілів по краях", () => {
    expect(indexingEnabled({ SITE_INDEXING: "on" })).toBe(true);
    expect(indexingEnabled({ SITE_INDEXING: "ON " })).toBe(true);
    expect(indexingEnabled({ SITE_INDEXING: " On" })).toBe(true);
  });

  it("порожньо, off, інші значення чи змінної нема — вимкнено", () => {
    expect(indexingEnabled({ SITE_INDEXING: "" })).toBe(false);
    expect(indexingEnabled({ SITE_INDEXING: "off" })).toBe(false);
    expect(indexingEnabled({ SITE_INDEXING: "true" })).toBe(false);
    expect(indexingEnabled({ SITE_INDEXING: "1" })).toBe(false);
    expect(indexingEnabled({})).toBe(false);
  });
});

describe("pageRobots", () => {
  const noindexFollow = { index: false, follow: true };

  it("індексація ввімкнена — robots сторінки як є", () => {
    expect(pageRobots(noindexFollow, true)).toEqual(noindexFollow);
  });

  it("індексація вимкнена — завжди noindex, nofollow", () => {
    expect(pageRobots(noindexFollow, false)).toEqual(CLOSED_ROBOTS);
  });
});
