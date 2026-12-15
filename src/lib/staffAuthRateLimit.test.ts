import { describe, expect, it } from "vitest";

import {
  createStaffAuthRateLimit,
  isNonCanonicalStaffAuthPath,
  isTotpPath,
  STAFF_AUTH_LIMITS,
  TOTP_SETUP_PATH,
  TOTP_VERIFY_PATH,
  tooManyAttemptsMessage,
} from "./staffAuthRateLimit";

const MIN = 60_000;
const LOGIN = "/api/users/login";
const FORGOT = "/api/users/forgot-password";

describe("createStaffAuthRateLimit", () => {
  it("вхід: 10 спроб за 15 хв з IP, 11-та — 429 з Retry-After до кінця вікна", async () => {
    const check = createStaffAuthRateLimit();
    for (let i = 0; i < 10; i++) expect(await check("POST", LOGIN, "1.2.3.4", i * 1000)).toBeNull();
    expect(await check("POST", LOGIN, "1.2.3.4", 10_000)).toEqual({ retryAfterSec: 15 * 60 - 10 });
    // Інший IP — свій лічильник
    expect(await check("POST", LOGIN, "5.6.7.8", 10_000)).toBeNull();
    // Після вікна — знову можна
    expect(await check("POST", LOGIN, "1.2.3.4", 15 * MIN)).toBeNull();
  });

  it("відновлення пароля: 5 за годину, окремо від входу", async () => {
    const check = createStaffAuthRateLimit();
    for (let i = 0; i < 10; i++) await check("POST", LOGIN, "ip", i);
    for (let i = 0; i < 5; i++) expect(await check("POST", FORGOT, "ip", i)).toBeNull();
    expect(await check("POST", FORGOT, "ip", 5)).toEqual({ retryAfterSec: 60 * 60 });
  });

  it("ліміти — як у специфікації", () => {
    expect(STAFF_AUTH_LIMITS[LOGIN]).toEqual({ limit: 10, windowMs: 15 * MIN });
    expect(STAFF_AUTH_LIMITS[FORGOT]).toEqual({ limit: 5, windowMs: 60 * MIN });
    expect(STAFF_AUTH_LIMITS[TOTP_VERIFY_PATH]).toEqual({ limit: 10, windowMs: 15 * MIN });
    expect(STAFF_AUTH_LIMITS[TOTP_SETUP_PATH]).toEqual({ limit: 10, windowMs: 15 * MIN });
  });

  it("коди 2FA: перевірка й налаштування — окремі лічильники, не з'їдають ліміт входу", async () => {
    const check = createStaffAuthRateLimit();
    for (let i = 0; i < 10; i++) expect(await check("POST", TOTP_VERIFY_PATH, "ip", i)).toBeNull();
    expect(await check("POST", TOTP_VERIFY_PATH, "ip", 10)).not.toBeNull();
    expect(await check("POST", TOTP_SETUP_PATH, "ip", 10)).toBeNull();
    expect(await check("POST", LOGIN, "ip", 10)).toBeNull();
  });

  it("лише POST на ці два шляхи; слеш у кінці не обходить ліміт", async () => {
    const check = createStaffAuthRateLimit({ [LOGIN]: { limit: 1, windowMs: MIN } });
    expect(await check("GET", LOGIN, "ip", 0)).toBeNull();
    expect(await check("POST", "/api/users/me", "ip", 0)).toBeNull();
    expect(await check("POST", LOGIN, "ip", 0)).toBeNull();
    expect(await check("POST", `${LOGIN}/`, "ip", 1)).not.toBeNull();
  });

  it("Retry-After — щонайменше 1 секунда", async () => {
    const check = createStaffAuthRateLimit({ [LOGIN]: { limit: 1, windowMs: 500 } });
    await check("POST", LOGIN, "ip", 0);
    expect(await check("POST", LOGIN, "ip", 499)).toEqual({ retryAfterSec: 1 });
  });
});

describe("isNonCanonicalStaffAuthPath", () => {
  it("обмежений шлях в іншому регістрі — так (proxy його не порахував би)", () => {
    for (const path of ["/api/users/LOGIN", "/api/Users/login/", "/api/users/Forgot-Password", "/api/VERIFY-TOTP", "/api/Setup-Totp"]) {
      expect(isNonCanonicalStaffAuthPath(path)).toBe(true);
    }
  });

  it("канонічний шлях чи необмежений ендпоінт — ні", () => {
    for (const path of [LOGIN, `${LOGIN}/`, FORGOT, TOTP_VERIFY_PATH, TOTP_SETUP_PATH, "/api/Products", "/api/users/ME", "/api/Remove-Totp", ""]) {
      expect(isNonCanonicalStaffAuthPath(path)).toBe(false);
    }
  });
});

describe("isTotpPath", () => {
  it("лише ендпоінти 2FA, зі слешем у кінці теж", () => {
    expect(isTotpPath(TOTP_VERIFY_PATH)).toBe(true);
    expect(isTotpPath(`${TOTP_SETUP_PATH}/`)).toBe(true);
    expect(isTotpPath(LOGIN)).toBe(false);
    expect(isTotpPath("/api/remove-totp")).toBe(false);
  });
});

describe("tooManyAttemptsMessage", () => {
  it("хвилини округлюються вгору, мінімум 1", () => {
    expect(tooManyAttemptsMessage(890)).toBe("Забагато спроб. Спробуйте за 15 хв.");
    expect(tooManyAttemptsMessage(1)).toBe("Забагато спроб. Спробуйте за 1 хв.");
  });
});
