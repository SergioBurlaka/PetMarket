---
paths:
  - "src/payload.config.ts"
  - "src/migrations/**"
  - "src/seed/**"
  - "docker-compose.yml"
  - ".env.example"
  - "next.config.ts"
  - "vitest.config.ts"
---

# Payload, БД, міграції, seed

Команди запуску — `README.md`.

## Конфіг ← `src/payload.config.ts`

- Postgres-адаптер з `DATABASE_URI`, `secret` — `PAYLOAD_SECRET`; адмінка українською
  (`i18n` `uk`). `admin.meta`: `titleSuffix` «— My Pets Shop» (пробіл перед суфіксом Payload ставить
  сам: «Увійти — My Pets Shop»); `description` і `openGraph` (`siteName` «My Pets Shop») — інакше
  в мета-тегах адмінки «Payload App»; іконка вкладки (`icons`) — та сама, що в сайту: `/icon.svg`,
  `/favicon.ico`. Брендовані компоненти адмінки (`admin.components`) — `staff-access.md`.
- `csrf`/`cors` = `[SITE_URL]`, `graphQL: { disable: true }`, без `serverURL`, пошта
  `nodemailerAdapter` лише при `SMTP_HOST` (`smtpSettingsFrom`) — `staff-auth-security.md`.
- `plugins`: `nestedDocsPlugin`, потім `...staffTotpPlugins` (2FA) — **завжди останні**, інакше
  колекції пізніших плагінів лишаться без перевірки коду (`staff-auth-security.md`). Після зміни
  плагінів у dev — повний перезапуск `npm run dev`: стратегії входу Payload збирає при старті.
- Адмінка й API — `src/app/(payload)/` (файли згенеровані Payload, руками не правити);
  сайт — `src/app/(frontend)/`. Alias `@payload-config` → `src/payload.config.ts` (`tsconfig.json`).
  Alias `@/*` → `src/*` — у `tsconfig.json` і такий самий у `vitest.config.ts`.
- `next.config.ts` обгорнутий у `withPayload`; webpack `extensionAlias` дає імпортувати
  TS-файли з розширенням `.js` (ESM у Payload).
- Локальна БД — `postgres:17` з `docker-compose.yml`, хост-порт **5434** (5432/5433 на машині
  розробника зайняті), user/password/db = `petmarket`.
- Там само dev-пошта — `mailpit` (`axllent/mailpit`): SMTP `127.0.0.1:1025`, листи видно на
  `http://localhost:8025`; у `.env` — `SMTP_HOST=localhost`, `SMTP_PORT=1025`, `MAIL_FROM` (`.env.example`).
- `vitest.config.ts` виключає `.next/**` (до `configDefaults.exclude`): `next build` кладе копію
  `src/` разом із тестами в `.next/standalone`.

## Згенеровані файли — не редагувати руками

- `src/payload-types.ts` — `npm run generate:types` після зміни колекцій/полів.
- `src/app/(payload)/admin/importMap.js` — `npm run generate:importmap` після зміни
  admin-компонентів; комітиться повністю.
- `src/migrations/**` — `npm run migrate:create -- <назва>`; ESLint їх ігнорує.

## Міграції

- У dev схема синхронізується автоматично (push: `NODE_ENV !== "production"`). Продакшн — лише
  закомічені міграції з `src/migrations/` (`migrationDir`); Payload застосовує невиконані сам при
  старті сервера (`prodMigrations` з `src/migrations/index.ts`, `src/instrumentation.ts`) — `npm run migrate`
  на сервері не потрібен. Бойову БД не запускати в dev — `deploy.md`.
- Нова міграція (`npm run migrate:create -- <назва>`) потрапляє в `src/migrations/index.ts` —
  комітити разом зі зміною колекцій. Міграції лише додають поля: відкат образу їх не скасовує.
- Міграції: `20261201_173252_initial`, `20261201_190241_categories_home_fields`
  (`categories.short_name`, `categories.show_on_home`), `20261201_214038_products_catalog_fields`
  (похідні поля товару `min_price_kopiyky`, `in_stock`, `has_discount`, `sort_weight` з індексами),
  `20261202_123141_product_pack_amount_weight_step` (`products_variants.pack_amount`/`pack_unit`,
  default `step_grams` = 10 і бекфіл `step_grams = 10` для всіх товарів `kg`; `down` повертає
  default 100, але старі кроки не відновлює — вони ніде не збережені),
  `20261202_152641_orders_checkout_fields` (`orders.source` enum `site`/`admin` з default `admin`,
  `orders.checkout_key` з unique-індексом, `orders_items.pack_label`, `orders_items.preorder`),
  `20261202_171442_orders_nova_poshta_fields` (`orders.np_warehouse_kind` enum `branch`/`postomat`,
  `orders.np_verified` boolean), `20261203_105213_orders_telegram_notification`
  (`orders.notification_telegram_sent_at` timestamptz, `orders.notification_telegram_error` varchar),
  `20261203_120349_pages_and_seller` (таблиця `pages` з enum `enum_pages_slug` і unique-індексом
  `pages_slug_idx`; `site_settings.seller_name`/`seller_tax_id`/`seller_address`/`seller_email`),
  `20261203_184249_min_grams_default_50` (default `products.min_grams` 100 → 50; наявні значення
  не змінює — їх оновлено одноразовим скриптом через Local API),
  `20261215_210925_staff_totp` (таблиця `totp_attempts` — `id` varchar, `attempts`, `lock_until`;
  `users.totp_secret` varchar; 2FA персоналу — `staff-auth-security.md`, від цих назв залежить
  `scripts/staff-reset-2fa.mjs`), `20261216_201610_hero_image_store_photo` (`stores.photo_id`,
  `site_settings.hero_image_id` — FK на `media` з `ON DELETE set null`, з індексами).
- Бекфіл даних у міграції — чистим SQL, а не `payload.update`: міграція не залежить від
  майбутньої схеми й валідації і не чіпає `updated_at` (від нього залежить сортування
  «популярні»). Бекфіл похідних полів повторює правила `src/lib/productDerived.ts`.

## Build

- `npm run build` не потребує БД: жодна сторінка не читає Payload під час збирання.
  Сторінки, що читають Payload, робити динамічними (`await connection()`, як layout сайту,
  головна, каталог і сторінка товару), а не статичними; `generateMetadata`, що читає Payload, — теж.

## Seed ← `src/seed/index.ts`, дані — `src/seed/data.ts`

- Запуск `npm run seed` (`payload run`). Ідемпотентний: `upsert` шукає запис і оновлює,
  інакше створює (крім `pages` — див. нижче). Ключі: `animals`/`categories`/`brands` — `slug`, `stores` — `address`,
  `products` — `sku`, `users` — `email`.
- Персонал — `seedStaff` → `seedUser`; пошук наявного — за email у нижньому регістрі (так
  його зберігає Payload), пароль наявного не перезаписується.
  - Адмін — з `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` (без них seed падає з помилкою);
    наявному повертається `role: "admin"` (`forceRole`) — інакше нікому керувати користувачами.
  - Тестовий менеджер (необов'язково) — з `SEED_MANAGER_EMAIL`/`SEED_MANAGER_PASSWORD`: обидві
    порожні — не створюється; задана одна — помилка; email збігається з адмінським (без
    регістру) — помилка. `SEED_ADMIN_PASSWORD`/`SEED_MANAGER_PASSWORD` коротші за 12 символів —
    помилка (`staffPasswordError`, те саме правило, що в адмінці; у тексті — назва змінної, без
    значення). Змінні перевіряються до будь-якого запису. Наявному менеджеру ні роль,
    ні пароль не змінюються (його могли підвищити в адмінці).
- Категорії — дворівневі (`children` у `data.ts`), `order` — за позицією в масиві.
- Товари: 43, з них 42 опубліковані й одна чернетка (перевірка, що чернетки не видно);
  25 — у «Корм» (різні бренди, ціни, наявність, на вагу й з фасуваннями — для фільтрів
  каталогу), наповнювачі — у підкатегоріях «Наповнювачів».
- Товари: `status` за замовчуванням `published`, `unit` — `piece`; фасування зберігають
  наявні `id` (`keepVariantIds`, зіставлення за `sku`) — інакше журнал складу отримав би
  «списання + надходження» на кожен повторний seed.
- Товари на вагу — `stepGrams: 10`, без `minGrams` (типовий мінімум 50 г); усі фасування мають `packAmount`/`packUnit` (наповнювачі — `ml`).
  Опис у `data.ts` — простий текст (абзаци через порожній рядок), `lexicalFromText` перетворює
  його на документ Lexical; є лише в частини товарів (PM-0001, PM-0004, PM-0005).
- Хітів (`badges: ["hit"]`) — рівно 8 (`HOME_LIMITS.hits`, два повні ряди). `badges` товару пишеться
  явно (`?? []`): повторний seed повертає бейджі до `data.ts`, і «hit», відмічений в адмінці, знімається.
- Категорії: `shortName` і `showOnHome` пишуться явно (`?? null` / `?? false`, дочірні —
  завжди `false`), щоб повторний seed повертав плитки головної до стану з `data.ts`.
- `siteSettings` — з `siteSettings` у `src/seed/data.ts`.
- Текстові сторінки — `seedPages`: `parsePagesDraft` читає `docs/content/pages-draft.md`,
  `convertMarkdownToLexical` з редактором на `pageContentFeatures` (`text-pages.md`). Створюються
  лише відсутні за `slug`; наявні не перезаписуються — їх могли відредагувати в адмінці.
- Усі операції seed передають `context: DISABLE_REVALIDATE` (`src/hooks/revalidate.ts`):
  seed іде поза Next і кеш сайту не скидає — при запущеному сервері сайт оновиться за
  годину або після збереження відповідного запису в адмінці (див. `home-and-cache.md`).
