import type { Config } from "payload";
import { describe, expect, it } from "vitest";

import { STAFF_TOTP_UK, staffTotpPlugins } from "./staffTotp";

// Мінімальний конфіг: колекція users, як у проєкті
const baseConfig = {
  collections: [{ slug: "users", auth: true, fields: [] }],
  globals: [],
  i18n: { fallbackLanguage: "uk", translations: { uk: { general: { save: "Зберегти" } } } },
} as unknown as Config;

const apply = async () => {
  let config = baseConfig;
  for (const plugin of staffTotpPlugins) config = await plugin(config);
  return config;
};

describe("staffTotpPlugins", () => {
  it("наші тексти 2FA перекривають переклад плагіна, решта перекладів лишається", async () => {
    const config = await apply();
    const uk = config.i18n?.translations?.uk as unknown as {
      general: { save: string };
      totpPlugin: { configured?: string; verify: { title: string }; setup: { description: string; enterCode: string } };
    };
    expect(uk.general.save).toBe("Зберегти");
    expect(uk.totpPlugin.verify.title).toBe("Підтвердження входу");
    expect(uk.totpPlugin.setup.description).toBe(STAFF_TOTP_UK.setup.description);
    expect(uk.totpPlugin.setup.enterCode).toBe("Введіть {digits}-значний код із застосунку-автентифікатора");
    // Ключі плагіна, яких ми не задаємо, не губляться
    expect(uk.totpPlugin.configured).toBeTruthy();
  });

  it("2FA обов'язкова для персоналу (forceSetup) і лише для колекції users", async () => {
    const config = await apply();
    expect(config.custom?.totp.pluginOptions).toMatchObject({ collection: "users", forceSetup: true });
  });

  it("секрет 2FA не читається й не змінюється через API, прихований в адмінці", async () => {
    const config = await apply();
    const users = config.collections?.find((c) => c.slug === "users");
    const secret = users?.fields.find((f) => "name" in f && f.name === "totpSecret") as unknown as {
      access: { read: (args: never) => boolean; update: (args: never) => boolean };
      admin: { hidden: boolean };
      saveToJWT?: boolean;
    };
    const args = { req: { user: { id: 1, role: "admin" } } } as never;
    expect(secret.access.read(args)).toBe(false);
    expect(secret.access.update(args)).toBe(false);
    expect(secret.admin.hidden).toBe(true);
    expect(secret.saveToJWT).toBeFalsy();
  });

  it("екрани налаштування й введення коду — наші (з «Вийти»), serverProps плагіна лишаються", async () => {
    const config = await apply();
    const views = Object.values(config.admin?.components?.views ?? {}) as { path?: string; Component: { path: string; serverProps?: unknown } }[];
    const totpViews = views.filter((v) => v.path === "/setup-totp" || v.path === "/verify-totp");
    expect(totpViews.length).toBeGreaterThan(0);
    for (const view of totpViews) {
      expect(view.Component.path).toMatch(/^@\/components\/admin\/StaffTotpViews#StaffTotp(Setup|Verify)$/);
      expect(view.Component.serverProps).toBeTruthy();
    }
  });

  it("ендпоінти коду 2FA у іншому регістрі шляху — 404, обробник плагіна не викликається", async () => {
    const config = await apply();
    const verify = config.endpoints?.find((e) => e.path === "/verify-totp");
    const call = (pathname: string) => verify!.handler({ pathname } as never) as Promise<Response>;
    const upper = await call("/api/VERIFY-TOTP");
    expect(upper.status).toBe(404);
    expect(await upper.json()).toMatchObject({ ok: false });
    // Канонічний шлях іде в плагін (без користувача він відмовляє сам — але не 404)
    const canonical = await call("/api/verify-totp").catch(() => null);
    expect(canonical?.status).not.toBe(404);
  });
});
