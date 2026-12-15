// Ліміт запитів за ключем (IP). Інтерфейс окремо від реалізації: action отримує RateLimiter і не знає,
// де лічильники. Інтерфейс асинхронний — реалізація з Postgres чи Redis вкладеться в нього без змін у коді,
// що його викликає. Зараз — у пам'яті процесу: продакшн — один контейнер застосунку на VPS
// (docker-compose.prod.yml), і цього достатньо. Борг актуальний лише при кількох інстансах чи на
// serverless — тоді ліміт у пам'яті майже не діє (README, «Технічний борг»).

export type RateLimitResult = { allowed: boolean; retryAfterMs: number };

export interface RateLimiter {
  /** Зарахувати спробу для ключа на момент `now` (мс) */
  hit(key: string, now: number): Promise<RateLimitResult>;
}

type MemoryOptions = {
  /** Скільки спроб дозволено у вікні */
  limit: number;
  windowMs: number;
  /** Після скількох ключів чистити прострочені (щоб пам'ять не росла від разових IP) */
  sweepAfterKeys?: number;
};

/** Ковзне вікно: пам'ятаємо час кожної спроби за останні windowMs */
export function createMemoryRateLimiter({ limit, windowMs, sweepAfterKeys = 1000 }: MemoryOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  const recent = (key: string, now: number) => (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  const sweep = (now: number) => {
    for (const key of hits.keys()) {
      const left = recent(key, now);
      if (left.length === 0) hits.delete(key);
      else hits.set(key, left);
    }
  };

  const hitSync = (key: string, now: number): RateLimitResult => {
    if (hits.size > sweepAfterKeys) sweep(now);
    const times = recent(key, now);
    if (times.length >= limit) {
      hits.set(key, times);
      return { allowed: false, retryAfterMs: times[0] + windowMs - now };
    }
    hits.set(key, [...times, now]);
    return { allowed: true, retryAfterMs: 0 };
  };

  return { hit: async (key, now) => hitSync(key, now) };
}
