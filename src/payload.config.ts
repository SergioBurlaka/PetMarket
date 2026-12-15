import { postgresAdapter } from "@payloadcms/db-postgres";
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import { nestedDocsPlugin } from "@payloadcms/plugin-nested-docs";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { uk } from "@payloadcms/translations/languages/uk";
import path from "path";
import { buildConfig } from "payload";
import sharp from "sharp";
import { fileURLToPath } from "url";

import { Animals } from "./collections/Animals";
import { Brands } from "./collections/Brands";
import { Categories } from "./collections/Categories";
import { Media } from "./collections/Media";
import { Orders } from "./collections/Orders";
import { Pages } from "./collections/Pages";
import { Products } from "./collections/Products";
import { StockMovements } from "./collections/StockMovements";
import { Stores } from "./collections/Stores";
import { Users } from "./collections/Users";
import { SiteSettings } from "./globals/SiteSettings";
import { smtpSettingsFrom } from "./lib/email/smtp";
import { SITE_URL } from "./lib/siteUrl";
import { migrations } from "./migrations";
import { staffTotpPlugins } from "./plugins/staffTotp";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Пошта (відновлення пароля персоналу). Без SMTP_HOST адаптера нема: Payload пише в лог лише
// отримувача й тему — посилання там нема, тож відновити пароль без SMTP неможливо
// (попередження при старті — src/lib/startupChecks.ts)
const smtp = smtpSettingsFrom(process.env);

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      // Бренд магазину замість Payload: логотип на сторінці входу, лапка в шапці адмінки
      graphics: {
        Logo: "@/components/admin/AdminLogo",
        Icon: "@/components/admin/AdminIcon",
      },
      // Сторінка входу: заголовок над полями; під формою — шлях на сайт і копірайт.
      // Вигляд сторінок входу — src/app/(payload)/custom.scss
      beforeLogin: ["@/components/admin/LoginIntro"],
      // Шлях назад на сайт: під формою входу й внизу бічного меню (над кнопкою виходу)
      afterLogin: ["@/components/admin/BackToSite", "@/components/admin/LoginFooter"],
      afterNavLinks: [{ path: "@/components/admin/BackToSite", clientProps: { variant: "nav" } }],
    },
    meta: {
      // Payload сам ставить пробіл між назвою сторінки й суфіксом: «Увійти — My Pets Shop»
      titleSuffix: "— My Pets Shop",
      // Інакше в мета-тегах і прев'ю посилання на адмінку — «Payload App» / опис Payload
      description: "Адмінка магазину My Pets Shop: товари, залишки, замовлення.",
      openGraph: {
        siteName: "My Pets Shop",
        description: "Адмінка магазину My Pets Shop: товари, залишки, замовлення.",
      },
      // Вкладка адмінки — з тією ж лапкою, що й сайт (src/app/icon.svg, favicon.ico)
      icons: [
        { rel: "icon", type: "image/svg+xml", url: "/icon.svg" },
        { rel: "icon", sizes: "any", url: "/favicon.ico" },
      ],
    },
  },
  // Адмінка українською для менеджерів магазинів
  i18n: {
    supportedLanguages: { uk },
    fallbackLanguage: "uk",
  },
  collections: [Orders, Products, Categories, Animals, Brands, Media, StockMovements, Stores, Pages, Users],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "",
  // Cookie-сесія персоналу приймається лише із запитів з нашого домену (Origin / Sec-Fetch-Site):
  // чужий сайт не зробить дію в адмінці від імені залогіненого менеджера. Local API (сторінки
  // сайту, server actions) це не зачіпає.
  // serverURL свідомо не задаємо: з ним Payload робить адреси фото абсолютними, а next/image
  // і JSON-LD розраховані на відносні /api/media/file/…. Посилання в листах будуємо від SITE_URL самі.
  csrf: [SITE_URL],
  cors: [SITE_URL],
  // GraphQL не використовуємо (сайт — Local API, адмінка — REST). Вимкнений, бо інакше
  // loginUser / forgotPasswordUser на /api/graphql обходили б ліміт спроб у src/proxy.ts (404)
  graphQL: { disable: true },
  email: smtp
    ? nodemailerAdapter({
        defaultFromName: smtp.fromName,
        defaultFromAddress: smtp.fromAddress,
        transportOptions: { host: smtp.host, port: smtp.port, secure: smtp.secure, auth: smtp.auth },
      })
    : undefined,
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI || "" },
    // Міграції лежать у src/migrations (npm run migrate:create). У dev схема синхронізується
    // автоматично (push); у продакшені push вимкнено явно, а невиконані міграції Payload
    // застосовує сам при ініціалізації (prodMigrations) — старт сервера, src/instrumentation.ts.
    // Тож бойову БД ніколи не запускати в dev: push позначає її і міграції почнуть питати підтвердження.
    migrationDir: path.resolve(dirname, "migrations"),
    push: process.env.NODE_ENV !== "production",
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    // Дерево категорій: breadcrumbs з повним шляхом «Наповнювачі › Силікагелеві»
    nestedDocsPlugin({
      collections: ["categories"],
      generateLabel: (_, doc) => String(doc.name),
      generateURL: (docs) => docs.map((doc) => `/${doc.slug}`).join(""),
    }),
    // Двофакторний вхід персоналу — обов'язково останнім (src/plugins/staffTotp.ts)
    ...staffTotpPlugins,
  ],
});
