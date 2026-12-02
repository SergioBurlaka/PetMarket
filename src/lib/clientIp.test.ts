import { describe, expect, it } from "vitest";

import { clientIpFrom, trustedProxyHops } from "./clientIp";

const headers = (h: Record<string, string>) => (name: string) => h[name] ?? null;

describe("clientIpFrom", () => {
  it("один проксі: береться адреса, яку дописав проксі, а не підставлена клієнтом", () => {
    expect(clientIpFrom(headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.7" }), 1)).toBe("203.0.113.7");
    expect(clientIpFrom(headers({ "x-forwarded-for": "203.0.113.7" }), 1)).toBe("203.0.113.7");
  });

  it("два проксі (CDN + nginx) — другий з кінця", () => {
    expect(clientIpFrom(headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.7, 10.0.0.2" }), 2)).toBe("203.0.113.7");
  });

  it("ланцюжок коротший — X-Real-IP, інакше unknown", () => {
    expect(clientIpFrom(headers({ "x-forwarded-for": "203.0.113.7", "x-real-ip": "198.51.100.1" }), 2)).toBe("198.51.100.1");
    expect(clientIpFrom(headers({}), 1)).toBe("unknown");
  });

  it("без проксі заголовкам не довіряємо", () => {
    expect(clientIpFrom(headers({ "x-forwarded-for": "6.6.6.6" }), 0)).toBe("direct");
  });
});

describe("trustedProxyHops", () => {
  it("ціле ≥ 0, інакше 1", () => {
    expect(trustedProxyHops("2")).toBe(2);
    expect(trustedProxyHops("0")).toBe(0);
    expect(trustedProxyHops(undefined)).toBe(1);
    expect(trustedProxyHops("abc")).toBe(1);
  });
});
