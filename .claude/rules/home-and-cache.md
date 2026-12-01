---
paths:
  - "src/app/(frontend)/**"
  - "src/lib/cache.ts"
  - "src/lib/queries/**"
  - "src/hooks/**"
  - "src/lib/productView*.ts"
  - "src/lib/homeView*.ts"
  - "src/lib/format.ts"
  - "src/config/**"
---

# Головна сторінка, кеш і ревалідація

Колекції й поля — `catalog.md`. UI і токени — `docs/design-system.md`.

## Дані головної ← `src/lib/queries/home.ts`

- `getHomeData()` паралельно збирає блоки: `site` (global `siteSettings`), `animals`,
  `categories`, `hits`, `stores` (+ `storesHours`), `brands`. Кожен блок — окремий
  кешований getter (`getSite`, `getAnimals`, …) через Local API Payload.
- Сайт читає дані як відвідувач: `overrideAccess: false` (константа `AS_VISITOR`) —
  застосовуються доступи колекцій. Статус товару все одно фільтрується явно в `where`.
- Умови відбору — `src/lib/queries/filters.ts` (окремо, щоб тестувати без БД):
  `PUBLISHED`; `HOME_HITS_WHERE` — опубліковані з бейджем `hit` (сортування `-updatedAt`);
  `HOME_CATEGORIES_WHERE` — `showOnHome: true` (сортування `order`).
- Ліміти — `HOME_LIMITS` у `src/config/home.ts`: категорії 8, хіти 12, бренди 12.
- Запити беруть лише потрібні поля (`select` / `populate`); для фото в `populate` потрібен
  `filename` — без нього Payload не збирає `url` розміру.
- Getter повертає прості view-моделі (результат серіалізується в JSON), не документи Payload.

## View-моделі

- `src/lib/productView.ts` — `toProductCard` → `ProductCardView`:
  - ціна (`productPrice`): з фасуваннями — «від» найдешевшого; на вагу — «₴/кг»; інакше «₴».
    Стара ціна — лише якщо більша за поточну;
  - наявність (`isInStock`): є фасування із залишком; на вагу — залишку (г) вистачає на
    `minGrams` (за замовчуванням `DEFAULT_MIN_GRAMS` = 100); поштучно — > 0;
  - бейдж (`productBadge`), один за пріоритетом: `promo` (текст `promoLabel` або «Акція») →
    `new` → `hit`; товар на вагу без них — «На вагу»;
  - фото — перше з розміром `card`, інакше `null` (плейсхолдер).
- `src/lib/homeView.ts`: `telHref` (номер у будь-якому записі → `tel:+380…`, нерозпізнаний —
  `null`), `instagramHandle` (лише `https:` і `instagram.com` чи його піддомен, інакше `null`),
  `storeRouteUrl` (Google Maps за `lat`/`lng`, інакше за адресою), `hitFilters` («Усі» +
  тварини, для яких є хіти; підписи — `hitFilterLabels`), `commonHours` (спільний графік
  магазинів для підвалу або `null`), `toneAt` (ротація фонів pink → lavender → powder).
- Іконки з CMS — рядки; перевірка `isIconName` (`src/components/Icon.tsx`), невідома →
  запасна (`box` для категорій, `star` для тварин).
- `formatPrice` (`src/lib/format.ts`) приймає лише копійки (`number`), конвертує через `kopiykyToUah`.

## Статичні тексти ← `src/config/home.ts`

Те, що не редагується в адмінці: `HOME_LIMITS`, `sidebarExtras` (Акції, Новинки),
`hitFilterLabels`, `benefits`, `footerColumns`.

## Сторінка ← `src/app/(frontend)/page.tsx`

- `await connection()` — сторінка динамічна: не пре-рендериться на build (build без БД),
  дані на запиті беруться з кешу.
- Блоки з порожніми даними ховаються: хіти (`page.tsx`), промо й плитки категорій (`Hero`),
  магазини, бренди, Instagram (`Sections.tsx`), верхня смуга й телефон (`Header`).

## Кешування ← `src/lib/cache.ts`

- **Кеш — лише через `src/lib/cache.ts`.** Запити в `src/lib/queries/` і хуки Payload
  не викликають `unstable_cache` / `revalidateTag` напряму (вимога користувача).
- `cached(fn, tags, key)` — обгортка `unstable_cache`; `key` явний і унікальний
  (`"home:hits"`), бо імена функцій у продакшн-збірці мінімізуються.
- `invalidate(tags)` — `revalidateTag(tag, { expire: 0 })`: наступний запит бачить нові дані.
  Поза запитом Next (`payload run`, скрипти) `revalidateTag` кидає помилку — `invalidate`
  лише пише `console.warn`.
- `TAGS` — один тег на колекцію/global: `products`, `categories`, `animals`, `brands`,
  `stores`, `site-settings`.
- Страхувальний строк `SAFETY_REVALIDATE_SECONDS` = 3600: хук Payload спрацьовує ще всередині
  транзакції, тож запит між скиданням і комітом може покласти в кеш старі дані — вони
  проживуть не довше години.
- **Новий getter тегувати всіма колекціями, які він читає, включно з `populate`**
  (напр. `getHits` — `products`, `brands`, `animals`).
- **Технічний борг:** перехід на "use cache" + cacheTag, коли Payload офіційно підтримає
  cacheComponents, змінюється лише `src/lib/cache.ts`.

## Ревалідація ← `src/hooks/revalidate.ts`

- `revalidateCollection(tags)` — `afterChange` + `afterDelete`; `revalidateGlobal(tags)` —
  `afterChange`. Обидва викликають `invalidate`.
- Підключено: `products`, `categories`, `animals`, `brands`, `stores` — свій тег;
  `media` → `products` + `brands` (фото карток і логотипи); global `siteSettings` → `site-settings`.
  У `products` хук іде після `logStockMovements`.
- `context: DISABLE_REVALIDATE` (`{ disableRevalidate: true }`) в операції вимикає скидання —
  так робить seed.
- Gotcha: зміни в БД повз Payload API або з `disableRevalidate` (seed при запущеному сервері)
  кеш не скидають — головна оновиться за годину (страхувальний строк) або одразу після
  будь-якого збереження в адмінці відповідної колекції.
