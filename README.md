# My Pets Shop

Інтернет-магазин зоотоварів (3 магазини, Запоріжжя): сайт і адмінка для менеджерів в одному
Next.js-застосунку.

## Стек

| Що | Версія |
| :-- | :-- |
| Node.js | `^22.23.5 \|\| ^24.22.3` (`engines` у `package.json`) |
| Next.js (App Router) | 16.4.6 |
| React | 19.2.9 |
| Payload CMS | 3.94.2 (адмінка й API всередині Next) |
| PostgreSQL | 17 (`docker-compose.yml`) |
| Tailwind CSS | 4 |
| TypeScript, Vitest | 5, 5 |

Сайт — `src/app/(frontend)/`, адмінка й API Payload — `src/app/(payload)/`,
конфіг Payload — `src/payload.config.ts`.

## Запуск локально

```bash
npm install
npm run db:up          # PostgreSQL 17 у Docker, хост-порт 5434
cp .env.example .env   # заповнити PAYLOAD_SECRET і SEED_ADMIN_*
npm run dev            # http://localhost:3000, адмінка — /admin
npm run seed           # тестові дані + адміністратор
```

- БД слухає на **5434** (5432/5433 на машині розробника зайняті іншими проєктами);
  `DATABASE_URI` у `.env.example` уже вказує на неї.
- `npm run seed` ідемпотентний: повторний запуск оновлює наявні записи, а не дублює.
  Адміністратора створює з `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`; пароль наявного не змінює.
- Без seed адмінка на порожній БД пропонує створити першого користувача — він стає адміністратором.

## Скрипти

| Команда | Що робить |
| :-- | :-- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | ESLint |
| `npm test` / `npm run test:watch` | Vitest |
| `npm run db:up` | підняти PostgreSQL (`docker compose up -d`) |
| `npm run seed` | тестові дані (`src/seed/`) |
| `npm run generate:types` | перегенерувати `src/payload-types.ts` після зміни колекцій |
| `npm run generate:importmap` | перегенерувати `src/app/(payload)/admin/importMap.js` після зміни admin-компонентів |
| `npm run migrate` | застосувати міграції з `src/migrations/` |
| `npm run migrate:create -- <назва>` | створити міграцію з поточної схеми |

## База даних і міграції

- У dev Payload синхронізує схему автоматично (push) — міграції не потрібні.
- Для продакшену схема — лише через закомічені міграції в `src/migrations/`:
  змінив колекції → `npm run migrate:create -- <назва>` → закомітити → на сервері `npm run migrate`.

## Build

`npm run build` не потребує БД: жодна сторінка не читає Payload під час збирання.
Головна читає Payload на запиті (`await connection()` — динамічний рендер); нові сторінки
з даними Payload теж мають бути динамічними, а не статичними — інакше build почне вимагати БД.
У CI БД буде service-контейнером.

## Кеш і ревалідація

- Дані сайту з Payload кешуються лише через `src/lib/cache.ts` (`cached` / `invalidate`,
  теги `TAGS` — по одному на колекцію). Хуки Payload (`src/hooks/revalidate.ts`) скидають
  теги після змін в адмінці — зміни видно без деплою. Страхувальний строк кешу — 1 година.
- `npm run seed` кеш не скидає (`context: DISABLE_REVALIDATE`), як і зміни в БД повз
  Payload API: якщо сервер запущений, головна оновиться за годину або після збереження
  відповідного запису в адмінці.
- **Технічний борг:** перехід на "use cache" + cacheTag, коли Payload офіційно підтримає
  cacheComponents, змінюється лише `src/lib/cache.ts`.

## Тести

`npm test` — Vitest; `vitest.config.ts` повторює аліас `@/*` → `src/*` з `tsconfig.json`.
