// Двофакторний вхід персоналу (TOTP) — плагін payload-totp. Обов'язковий для всіх, хто входить
// в адмінку (forceSetup): після пароля — екран налаштування (QR) або введення коду. Без коду
// REST/адмінка нічого не віддають, крім власного документа на час налаштування.
// Публічне читання для сайту — PUBLIC_READ_WITHOUT_TOTP у колекціях (src/access/index.ts).

import type { Config, Plugin } from "payload";
import { payloadTotp } from "payload-totp";

import { isNonCanonicalStaffAuthPath } from "@/lib/staffAuthRateLimit";

type TotpTexts = Record<string, unknown> & { setup?: Record<string, unknown>; verify?: Record<string, unknown> };

/** Наші тексти поверх перекладу плагіна (ключі — totpPlugin у payload-totp/dist/i18n/uk.js) */
export const STAFF_TOTP_UK = {
  authApp: "Застосунок-автентифікатор",
  setup: {
    title: "Налаштування входу з кодом",
    // Плагін рендерить опис як HTML — лише статичний текст
    description: "Відскануйте QR-код у застосунку-автентифікаторі й введіть код.",
    addCodeManually: "Ввести ключ вручну",
    button: "Підтвердити",
    // Цей самий рядок плагін показує й на екрані підтвердження входу
    enterCode: "Введіть {digits}-значний код із застосунку-автентифікатора",
    incorrectCode: "Невірний код. Перевірте, що час на телефоні правильний, і спробуйте ще раз.",
  },
  verify: { title: "Підтвердження входу" },
};

/** Плагін payload-totp кладе свій uk поверх наших перекладів — тому наші тексти ставимо після нього */
const staffTotpTexts: Plugin = (config: Config): Config => {
  const translations = (config.i18n?.translations ?? {}) as Record<string, Record<string, unknown>>;
  const uk = translations.uk ?? {};
  const plugin = (uk.totpPlugin ?? {}) as TotpTexts;
  return {
    ...config,
    i18n: {
      ...config.i18n,
      translations: {
        ...translations,
        uk: {
          ...uk,
          totpPlugin: {
            ...plugin,
            authApp: STAFF_TOTP_UK.authApp,
            setup: { ...plugin.setup, ...STAFF_TOTP_UK.setup },
            verify: { ...plugin.verify, ...STAFF_TOTP_UK.verify },
          },
        },
      } as NonNullable<Config["i18n"]>["translations"],
    },
  };
};

/**
 * Ендпоінти коду 2FA приймають лише шлях у нижньому регістрі: ліміт за IP у proxy рахує саме його,
 * а Payload знайшов би й `/api/VERIFY-TOTP` (`isNonCanonicalStaffAuthPath`).
 */
const canonicalTotpEndpoints: Plugin = (config: Config): Config => ({
  ...config,
  endpoints: (config.endpoints ?? []).map((endpoint) => {
    if (endpoint.path !== "/verify-totp" && endpoint.path !== "/setup-totp") return endpoint;
    const handler = endpoint.handler;
    return {
      ...endpoint,
      handler: (req) =>
        isNonCanonicalStaffAuthPath(req.pathname)
          ? Response.json({ ok: false, message: "Не знайдено." }, { status: 404 })
          : handler(req),
    };
  }),
});

/**
 * Плагіни 2FA — останніми в `plugins`: payload-totp обгортає доступ колекцій, доданих до нього,
 * а колекції плагінів після нього лишилися б без перевірки коду.
 */
export const staffTotpPlugins: Plugin[] = [
  payloadTotp({
    collection: "users",
    forceSetup: true,
    // Назва запису в застосунку-автентифікаторі: «My Pets Shop (email)»
    totp: { issuer: "My Pets Shop" },
  }),
  staffTotpTexts,
  canonicalTotpEndpoints,
];
