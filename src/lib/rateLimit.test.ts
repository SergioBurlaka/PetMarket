import { describe, expect, it } from "vitest";

import { createMemoryRateLimiter } from "./rateLimit";

const MIN = 60_000;

describe("createMemoryRateLimiter", () => {
  it("пропускає до ліміту, далі блокує до кінця вікна", async () => {
    const limiter = createMemoryRateLimiter({ limit: 5, windowMs: 10 * MIN });
    for (let i = 0; i < 5; i++) expect((await limiter.hit("1.2.3.4", i * MIN)).allowed).toBe(true);
    expect(await limiter.hit("1.2.3.4", 5 * MIN)).toEqual({ allowed: false, retryAfterMs: 5 * MIN });
  });

  it("вікно ковзне: стара спроба звільняє місце", async () => {
    const limiter = createMemoryRateLimiter({ limit: 2, windowMs: 10 * MIN });
    await limiter.hit("ip", 0);
    await limiter.hit("ip", 5 * MIN);
    expect((await limiter.hit("ip", 9 * MIN)).allowed).toBe(false);
    expect((await limiter.hit("ip", 10 * MIN)).allowed).toBe(true);
    expect((await limiter.hit("ip", 11 * MIN)).allowed).toBe(false);
  });

  it("ключі незалежні", async () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: MIN });
    expect((await limiter.hit("a", 0)).allowed).toBe(true);
    expect((await limiter.hit("b", 0)).allowed).toBe(true);
    expect((await limiter.hit("a", 1)).allowed).toBe(false);
  });

  it("заблоковані спроби не продовжують блокування", async () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: MIN });
    await limiter.hit("ip", 0);
    await limiter.hit("ip", MIN / 2);
    expect((await limiter.hit("ip", MIN)).allowed).toBe(true);
  });

  it("чистка прострочених ключів не скидає активні", async () => {
    const limiter = createMemoryRateLimiter({ limit: 1, windowMs: 10 * MIN, sweepAfterKeys: 2 });
    await limiter.hit("a", 0);
    await limiter.hit("b", 0);
    await limiter.hit("c", 0);
    expect((await limiter.hit("d", MIN)).allowed).toBe(true); // тут спрацьовує чистка
    expect((await limiter.hit("a", 2 * MIN)).allowed).toBe(false);
  });
});
