---
paths:
  - "src/payload.config.ts"
  - "src/migrations/**"
  - "src/seed/**"
  - "docker-compose.yml"
  - ".env.example"
  - "next.config.ts"
---

# Payload, БД, міграції, seed

Команди запуску — `README.md`.

## Конфіг ← `src/payload.config.ts`

- Postgres-адаптер з `DATABASE_URI`, `secret` — `PAYLOAD_SECRET`; адмінка українською
  (`i18n` `uk`), заголовок « — My Pets Shop».
- Адмінка й API — `src/app/(payload)/` (файли згенеровані Payload, руками не правити);
  сайт — `src/app/(frontend)/`. Alias `@payload-config` → `src/payload.config.ts` (`tsconfig.json`).
- `next.config.ts` обгорнутий у `withPayload`; webpack `extensionAlias` дає імпортувати
  TS-файли з розширенням `.js` (ESM у Payload).
- Локальна БД — `postgres:17` з `docker-compose.yml`, хост-порт **5434** (5432/5433 на машині
  розробника зайняті), user/password/db = `petmarket`.

## Згенеровані файли — не редагувати руками

- `src/payload-types.ts` — `npm run generate:types` після зміни колекцій/полів.
- `src/app/(payload)/admin/importMap.js` — `npm run generate:importmap` після зміни
  admin-компонентів; комітиться повністю.
- `src/migrations/**` — `npm run migrate:create -- <назва>`; ESLint їх ігнорує.

## Міграції

- У dev схема синхронізується автоматично (push). Продакшн — лише закомічені міграції з
  `src/migrations/` (`migrationDir`), застосування — `npm run migrate`.

## Build

- `npm run build` не потребує БД: жодна сторінка не читає Payload під час збирання.
  Сторінки, що читають Payload, робити dynamic/ISR, а не статичними.

## Seed ← `src/seed/index.ts`, дані — `src/seed/data.ts`

- Запуск `npm run seed` (`payload run`). Ідемпотентний: `upsert` шукає запис і оновлює,
  інакше створює. Ключі: `animals`/`categories`/`brands` — `slug`, `stores` — `address`,
  `products` — `sku`, `users` — `email`.
- Адмін — з `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` (без них seed падає з помилкою);
  наявному лише ставиться `role: "admin"`, пароль не перезаписується.
- Категорії — дворівневі (`children` у `data.ts`), `order` — за позицією в масиві.
- Товари: `status` за замовчуванням `published`, `unit` — `piece`; фасування зберігають
  наявні `id` (`keepVariantIds`, зіставлення за `sku`) — інакше журнал складу отримав би
  «списання + надходження» на кожен повторний seed.
- `siteSettings`: `topBarText`, а `instagramUrl` і `weeklyPromos` — з `src/data/home.ts`.
