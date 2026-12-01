# Завдання 01 — Payload CMS + PostgreSQL: база, адмінка, тестові дані

> Етап 1 з `claude/mvp-plan.md`. Виконавець — Claude Code у репозиторії `PetMarket`.
> Мова коментарів у коді та UI адмінки — українська. Ідентифікатори — англійською.

## Контекст

My Pets Shop — інтернет-магазин зоотоварів для 3 офлайн-магазинів у Запоріжжі.
Стек: Next.js (App Router) + TypeScript + Tailwind v4, **Payload CMS 3** всередині того ж застосунку, **PostgreSQL**.
Головна вже зверстана (`src/app/page.tsx`, дані тимчасово в `src/data/home.ts`) — **її вигляд не змінювати**.

Ключові рішення (див. `claude/decisions.md` у проєкті Claude):
- Склад **спільний** на всі 3 магазини → залишок — одне число на товар/фасування.
- Залишки в MVP **менеджер змінює вручну** в адмінці.
- Гроші — **тільки копійки (integer)**.
- Товар продається поштучно (`piece`) або на вагу (`kg`, кількість у грамах).
- Каталог: категорія (тип товару, дерево) + тварина (окремий вимір, many) — див. `catalog-structure` нижче.

## Що підготувати людині ДО запуску завдання

1. **Закомітити поточні зміни** (головна v2): `git add -A && git commit -m "feat: home v2 My Pets Shop"`.
2. **Node.js ≥ 20.9** (`node -v`).
3. **PostgreSQL** — один із варіантів:
   - A) **Docker Desktop** (рекомендовано): завдання створить `docker-compose.yml`, запуск `docker compose up -d`;
   - B) безкоштовна база в **Neon** (neon.tech) → скопіювати connection string.
4. Нічого з секретів не комітити: `DATABASE_URI`, `PAYLOAD_SECRET` — лише в `.env`.

## ⚠️ Сумісність версій — перевірити ПЕРШИМ кроком

Проєкт зараз на **Next.js 15.5.4**. Payload 3 підтримує лише певні діапазони Next.js
(на 01.12.2026 у документації: 15.2.9–15.2.x, 15.3.9–15.3.x, 15.4.11–15.4.x, 16.2.6+) — **15.5.x у списку немає**.

1. Відкрити актуальну сторінку https://payloadcms.com/docs/getting-started/installation і звірити вимоги.
2. Оновити `next`, `eslint-config-next`, `react`, `react-dom` до версій, сумісних з **останнім стабільним Payload 3.x** (орієнтир — `package.json` офіційного шаблону `create-payload-app`, шаблон `blank`). Не брати Payload 4 / beta.
3. Після оновлення: `npm run build` має проходити, головна виглядає як раніше.
4. Записати фінальні версії в README.

## Кроки

### 1. Встановлення
- `payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`, `sharp`, `graphql` (якщо вимагає).
- Структура App Router за документацією: route group `src/app/(frontend)/` для сайту (перенести туди поточні `page.tsx`, `layout.tsx`, `globals.css` без змін вигляду) і `src/app/(payload)/` для адмінки та API.
- `next.config.ts` → обгорнути в `withPayload`.
- `tsconfig.json` → alias `@payload-config` на `src/payload.config.ts`.
- `src/payload.config.ts`: postgres adapter (`DATABASE_URI`), `secret: process.env.PAYLOAD_SECRET`, lexical editor, sharp, `typescript.outputFile: src/payload-types.ts`, адмінка українською (`i18n` з `@payloadcms/translations/languages/uk`, якщо доступно).
- `docker-compose.yml` з `postgres:17` (або актуальний LTS), volume, порт 5432, user/password/db = `petmarket`.
- `.env.example` (БЕЗ реальних значень) + у `.gitignore` додати `!.env.example`.
- Скрипти в `package.json`: `payload`, `generate:types`, `seed`, `db:up` (`docker compose up -d`).

### 2. Колекції (`src/collections/*.ts`)

**users** (auth)
- `name` text; `role` select `admin` | `manager` (default `manager`, required).
- Доступ: `admin` — усе; `manager` — бачить і редагує себе; керувати користувачами може лише `admin`.

**media** (upload)
- `alt` text **required**; imageSizes: `thumbnail` 300, `card` 600, `full` 1200 (webp).

**animals**
- `name` (uk), `slug` unique, `icon` text (ім'я іконки з `src/components/Icon.tsx`), `order` number.

**categories**
- `name`, `slug` unique, `parent` relationship → categories (дерево), `icon`, `order`.

**brands**
- `name`, `slug` unique, `logo` upload (optional).

**stores**
- `name`, `address`, `note`, `hours` text, `phone`, `lat`/`lng` number (optional), `order`.

**products**
- `title` required; `slug` unique (автогенерація з title, транслітерація укр → лат); `sku` unique required; `barcode`.
- `brand` → brands; `category` → categories (required); `animals` → animals (hasMany).
- `description` richText; `composition` textarea; `images` upload hasMany → media.
- `unit` select `piece` | `kg` (default `piece`).
- `priceKopiyky` number integer ≥ 0 required — **для `kg` це ціна за 1 кг**; `oldPriceKopiyky` optional.
- Для `kg` (condition `unit === 'kg'`): `minGrams` (default 100), `stepGrams` (default 100).
- `stockQuantity` number integer ≥ 0 (шт або г), label «Залишок (шт / г)».
- `variants` array (optional): `label` («400 г», «2 кг»), `sku` unique, `priceKopiyky`, `oldPriceKopiyky`, `stockQuantity`. Якщо є варіанти — ціна/залишок беруться з них.
- `badges` select hasMany: `hit` | `new` | `promo`; `promoLabel` text («3+1»).
- `status` select `draft` | `published` (default `draft`) + `_status` drafts не вмикати (простіше).
- `seo` group: `title`, `description`.
- Admin: `useAsTitle: 'title'`, колонки списку: title, sku, priceKopiyky, stockQuantity, status. Поле ціни показувати менеджеру з підказкою «у копійках: 129,50 ₴ = 12950» (або кастомне поле з гривнями — на розсуд, але в БД — копійки).

**stockMovements**
- `product` → products, `variantSku` text, `delta` number (+/−), `quantityAfter`, `reason` select `manual` | `order` | `inventory`, `user` → users, `note`. Read-only для manager (створюються хуком).
- **Хук** `afterChange` на products: якщо змінився `stockQuantity` (або в будь-якому варіанті) — створити запис руху з `reason: manual` і поточним користувачем.

**orders** (лише схема, логіку оформлення — у наступних завданнях)
- `orderNumber` unique (формат `2026-000001`, генерувати в `beforeChange`).
- `customerName`, `phone` required.
- `items` array: `product` → products, `title`, `sku`, `unit`, `quantity` (шт або г), `priceKopiyky`, `totalKopiyky` — **знімок на момент замовлення**.
- `totalKopiyky`; `deliveryMethod` select `nova_poshta` | `pickup`.
- `npCity`, `npCityRef`, `npWarehouse`, `npWarehouseRef` (condition: nova_poshta); `store` → stores (condition: pickup).
- `comment`; `status` select `new` | `confirmed` | `ready` | `shipped` | `done` | `cancelled` (default `new`); `managerNote`.
- Доступ: create — поки лише admin/manager (публічне створення додамо в задачі про checkout); read/update — admin, manager.

**Globals: siteSettings**
- `phone`, `topBarText`, `instagramUrl`, `weeklyPromos` array (`label`, `badge`, `accent` navy|coral).

### 3. Доступи (загальне правило)
- Публічно (без логіну) **читати** можна: products зі `status = published`, categories, animals, brands, stores, media, siteSettings.
- Писати — тільки авторизовані admin/manager.
- `orders`, `users`, `stockMovements` — без публічного читання.

### 4. Seed (`src/seed/index.ts`, запуск `npm run seed`)
Ідемпотентний (повторний запуск не дублює — upsert за slug/sku):
- admin-користувач з `.env` (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`) — не хардкодити пароль;
- 5 тварин: Собаки `dog`, Коти `cat`, Папуги `parrot`, Гризуни `rodent`, Рибки `fish`;
- категорії з підкатегоріями (нижче);
- бренди: Royal Canin, Optimeal, Клуб 4 Лапи, Мяу!;
- 3 магазини: бульвар Центральний, 27 (Головний магазин); вул. Чарівна, 145г (ТЦ «Айсберг», 2 поверх); вул. Щаслива, 9 — графік «Пн–Пт 10:00–19:00 · Сб–Нд 10:00–17:30»;
- 15–20 тестових товарів з різних категорій і тварин; мінімум 2 на вагу (`kg`), 2 з варіантами фасування, 3 з `stockQuantity = 0`, бейджі hit/new/promo; ціни — правдоподібні тестові, назви без вигаданих конкретних SKU реальних брендів (бренд можна, назва загальна: «Сухий корм для дорослих котів»);
- siteSettings: topBarText «Самовивіз з 3 магазинів у Запоріжжі · Доставка Новою Поштою по всій Україні», instagramUrl, 3 акції тижня з `src/data/home.ts`.

Категорії (slug):
- Корм `food`; Смаколики `treats`; Іграшки `toys`; Ветеринарні препарати `vet`;
- Наповнювачі `litter` → Силікагелеві `silica`, Бентонітові `bentonite`, Деревні `wood`, Соєві `soy`;
- Амуніція `gear` → Нашийники `collars`, Шлейки `harnesses`;
- Одяг `clothes`; Миски `bowls`; Клітки `cages`; Аксесуари для кліток `cage-accessories`;
- Товари для відпочинку `rest` → Лежанки `beds`, Переноски `carriers`, Дряпки `scratchers`, М'які будиночки `houses`;
- Догляд `grooming` → Розчіски `brushes`, Кігтерізи `nail-clippers`, Шампуні `shampoos`, Зубна паста `toothpaste`, Зубні щітки `toothbrushes`;
- Різне `misc` → Сіно `hay`, Трава `grass`, Дистильована вода `distilled-water`.

### 5. Допоміжне
- `src/lib/money.ts`: `uahToKopiyky`, `kopiykyToUah` + юніт-тести (Vitest), якщо Vitest ще нема — додати.
- Згенерувати `src/payload-types.ts`.
- Оновити `README.md`: стек і версії, як підняти БД, `.env`, `npm run seed`, адреса адмінки `/admin`.

## Критерії готовності (перевірити самому)
- [ ] `docker compose up -d` (або Neon) + `npm run dev` → `/admin` відкривається, можна створити першого користувача / увійти seed-адміном.
- [ ] `npm run seed` двічі поспіль — без помилок і без дублів.
- [ ] У адмінці видно всі колекції, категорії відображаються деревом (parent), товари фільтруються за статусом.
- [ ] Зміна `stockQuantity` товару створює запис у `stockMovements` з користувачем.
- [ ] Неавторизований `GET /api/products` повертає лише `published`; `GET /api/orders` — 403.
- [ ] Головна `/` виглядає **так само**, як до завдання (поки на `src/data/home.ts`).
- [ ] `npm run build`, `tsc --noEmit`, `eslint`, тести — зелені.
- [ ] У git немає `.env` і секретів.

## Поза межами цього завдання
- Переведення головної на дані з Payload (завдання 02).
- Каталог, картка товару, кошик, checkout, Telegram, Нова Пошта.
- Деплой, сховище фото в S3/R2.

## Коміти
Невеликі логічні коміти (`chore: upgrade next for payload`, `feat(cms): add payload + postgres`, `feat(cms): collections`, `feat(cms): seed`). Не пушити без запиту.
