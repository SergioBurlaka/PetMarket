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
| zod (валідація оформлення) | 4.6.7 |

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
- `SITE_URL` — публічна адреса сайту (без `/` у кінці) для canonical і JSON-LD; серверна,
  читається в рантаймі, тож на build не потрібна. Не задано — `http://localhost:3000`
  (у продакшені з попередженням у лозі).
- `TRUSTED_PROXY_HOPS` — скільки проксі (nginx, балансувальник хостингу) стоїть перед
  застосунком; за ним береться IP з `X-Forwarded-For` для ліміту оформлення. Не задано — 1,
  `0` — без проксі. Має відповідати деплою, інакше ліміт обходиться підміною заголовка.

## Сторінки сайту

| Адреса | Що |
| :-- | :-- |
| `/` | головна |
| `/catalog` | усі товари з фільтрами |
| `/catalog/<категорія>/<підкатегорія>` | категорія за повним шляхом slug, з товарами підкатегорій |
| `/<тварина>` (`/dog`, `/cat`…) | товари для тварини |
| `/product/<slug>` | сторінка товару; `?pack=<sku>` — обране фасування |
| `/cart` | кошик |
| `/checkout` | оформлення замовлення (без реєстрації й онлайн-оплати) |
| `/checkout/thanks` | подяка після оформлення |
| `/admin` | адмінка Payload |

Фільтри каталогу — у query: `animal`, `brand` (повторювані), `unit=piece|kg`,
`price_from`/`price_to` (гривні), `in_stock=1`, `badge=promo|new|hit`,
`sort=popular|price_asc|price_desc|new`, `page`. Напр. `/catalog/food?brand=optimeal&in_stock=1&sort=price_asc`.

Кошик і обране зберігаються в браузері (`localStorage`: `mps-cart-v1`, `mps-favorites-v1`;
контакти останнього оформлення — `mps-checkout-v1`); сторінки `/favorites` поки немає.
Замовлення з сайту потрапляють у колекцію `orders` (джерело «Сайт»), ціни перераховує сервер.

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
Layout сайту (шапка й підвал), головна, каталог, сторінка товару, оформлення й подяка читають Payload на запиті
(`await connection()` — динамічний рендер); нові сторінки з даними Payload теж мають бути динамічними, а не статичними — інакше build почне вимагати БД.
У CI БД буде service-контейнером.

## Кеш і ревалідація

- Дані сайту з Payload кешуються лише через `src/lib/cache.ts` (`cached` / `invalidate`,
  теги `TAGS` — по одному на колекцію). Хуки Payload (`src/hooks/revalidate.ts`) скидають
  теги після змін в адмінці — зміни видно без деплою. Страхувальний строк кешу — 1 година.
- `npm run seed` кеш не скидає (`context: DISABLE_REVALIDATE`), як і зміни в БД повз
  Payload API: якщо сервер запущений, сайт оновиться за годину або після збереження
  відповідного запису в адмінці.
- **Технічний борг:** перехід на "use cache" + cacheTag, коли Payload офіційно підтримає
  cacheComponents, змінюється лише `src/lib/cache.ts`.

## Технічний борг

- **Ліміт запитів у пам'яті.** Оформлення (5 спроб / 10 хв з IP) і перевірка цін кошика
  (60 / хв) рахуються в пам'яті процесу. На serverless-хостингу (Vercel) ліміт у пам'яті майже не
  працює, бо інстансів багато; перед деплоєм замінити реалізацію (`RateLimiter` у
  `src/lib/rateLimit.ts` — таблиця в Postgres або Redis).
- `TRUSTED_PROXY_HOPS` має відповідати кількості проксі на деплої — інакше ліміт обходиться.

## Тести

`npm test` — Vitest; `vitest.config.ts` повторює аліас `@/*` → `src/*` з `tsconfig.json`.
