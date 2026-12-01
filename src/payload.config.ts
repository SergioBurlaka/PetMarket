import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { uk } from "@payloadcms/translations/languages/uk";
import path from "path";
import { buildConfig } from "payload";
import sharp from "sharp";
import { fileURLToPath } from "url";

import { Media } from "./collections/Media";
import { Users } from "./collections/Users";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: " — My Pets Shop" },
  },
  // Адмінка українською для менеджерів магазинів
  i18n: {
    supportedLanguages: { uk },
    fallbackLanguage: "uk",
  },
  collections: [Users, Media],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI || "" },
    // Міграції продакшену лежать у src/migrations (payload migrate:create / migrate);
    // у dev схема синхронізується автоматично (push)
    migrationDir: path.resolve(dirname, "migrations"),
  }),
  sharp,
});
