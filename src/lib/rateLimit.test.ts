import { describe, expect, it } from "vitest";

import { createMemoryRateLimiter } from "./rateLimit";

const MIN = 60_000;

describe("createMemoryRateLimiter", () => {
  it("пропускає до ліміту, далі блокує до кінця вікна", () => {
    const limiter = createMemoryRateLimiter({ limit: 5, windowMs: 10 * MIN });
    for (let i = 0; i < 5; i++) expect(limiter.hit("1.2.3.4", i * MIN).allowed).toBe(true);
    expect(limiter.hit("1.2.3.4", 5 * MIN)).toEqual({ allowed: false, retryAfterMs: 5 * MIN });
  });

  it("вікно ковзне: стара спроба звільняє місце", () => {
    const limiter = createMemoryRateLimiter({ limit: 2, windowMs: 10 * MIN });
    limiter.hit("ip", 0);
    limiter.hit("ip", 5 * MIN);
    expect(limiter.hit("ip", 9 * MIN).allowed).toBe(false);
    expect(limiter.hit("ip", 10 * MIN).allowed).toBe(true);
    expect(limiter.hit("ip", 11 * MIN).allowed).toBe(false);
  });

  it("ключі незалежні", () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: MIN });
    expect(limiter.hit("a", 0).allowed).toBe(true);
    expect(limiter.hit("b", 0).allowed).toBe(true);
    expect(limiter.hit("a", 1).allowed).toBe(false);
  });

  it("заблоковані спроби не продовжують блокування", () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: MIN });
    limiter.hit("ip", 0);
    limiter.hit("ip", MIN / 2);
    expect(limiter.hit("ip", MIN).allowed).toBe(true);
  });

  it("чистка прострочених ключів не скидає активні", () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: 10 * MIN, sweepAfterKeys: 2 });
    limiter.hit("a", 0);
    limiter.hit("b", 0);
    limiter.hit("c", 0);
    expect(limiter.hit("d", MIN).allowed).toBe(true); // тут спрацьовує чистка
    expect(limiter.hit("a", 2 * MIN).allowed).toBe(false);
  });
});
