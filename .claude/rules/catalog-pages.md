---
paths:
  - "src/app/(frontend)/catalog/**"
  - "src/app/(frontend)/[animal]/**"
  - "src/components/catalog/**"
  - "src/lib/catalog/**"
  - "src/lib/queries/catalog.ts"
  - "src/config/catalog.ts"
  - "src/lib/reservedSlugs*.ts"
  - "src/lib/siteUrl.ts"
---

# Сторінки каталогу: маршрути, фільтри, фасети, SEO

Колекції й похідні поля товару (`minPriceKopiyky`, `inStock`, `hasDiscount`, `sortWeight`) —
`catalog.md`. Кеш, шапка/підвал — `home-and-cache.md`; картка товару — `product-card.md`. UI — `docs/design-system.md`.

## Маршрути

Усі рендерить спільний `CatalogView` (`src/components/catalog/CatalogView.tsx`); спільне
для сторінок — `src/app/(frontend)/catalog/shared.ts` (`readFilters`, `assertPageExists`,
`catalogMetadata`). Сторінки й `generateMetadata` викликають `await connection()` — рендер
динамічний, build не ходить у БД.

- `/catalog` — усі опубліковані товари; чипи — кореневі категорії, в гілці яких є товари.
- `/catalog/[...slug]` — категорія за **повним шляхом** slug (`/catalog/litter/silica`):
  `findByPath` вимагає, щоб кожен slug був дитиною попереднього; невідомий шлях → 404.
  Показує товари категорії **й усіх нащадків** (`descendantIds`). Чипи — «Усі» + підкатегорії
  з товарами (без підкатегорій — без чипів). URL категорії — `categoryHref` (склеєні slug предків).
- `/[animal]` (`/dog`, `/cat`) — сторінка тварини на верхньому рівні. Список тварин — з кешу
  (`getAnimals`), тож невідомий slug → 404 без запиту до БД. Тварина зафіксована: параметр
  `animal` з URL не читається (`readFilters(…, { lockAnimal: true })`), група «Тварина» схована.
  Плитки — кореневі категорії з товарами для цієї тварини, ведуть на
  `/catalog/<slug>?animal=<тварина>`. H1 — `animalPageTitles` (`src/config/catalog.ts`),
  невідома в ньому тварина — «Товари: <назва>».
- `/search?q=…` — той самий `CatalogView` з умовою запиту — `search.md`.
- Статичні маршрути (`/catalog`, `/admin`, `/api`) і службові файли (`icon`, `manifest`,
  `favicon`…) мають пріоритет над `/[animal]`.
- 404 — `src/app/(frontend)/not-found.tsx` (посилання «До каталогу», «На головну»).

## Зарезервовані slug ← `src/lib/reservedSlugs.ts`

- `RESERVED_TOP_LEVEL_SLUGS` — slug сторінок сайту (наявних і запланованих), службових файлів
  і маршрутів (`np`, `healthz` — `deploy.md`);
  `isReservedSlug` (без урахування регістру й пробілів по краях) перевіряє поле `slug` колекції
  `animals` (`slugField("name", validate)` у `src/collections/Animals.ts`) — тварина з таким
  slug перекрила б сторінку.
- **Додаючи нову сторінку верхнього рівня — додай її slug у список.**

## Параметри URL ← `src/lib/catalog/params.ts`

Стан фільтрів живе лише в URL. `parseCatalogParams(params, known, { withQuery })` → `CatalogFilters`:

| Параметр | Значення |
| :-- | :-- |
| `q` | пошуковий запит (`cleanQuery`, `search.md`); читається лише з `withQuery` (сторінка `/search`), інакше `null` |
| `animal`, `brand` | slug; повторювані (`?brand=a&brand=b`) або через кому; лише відомі (з CMS), дублікати прибираються |
| `unit` | `piece` \| `kg` |
| `price_from`, `price_to` | гривні (кома як десятковий роздільник) → копійки (`uahToKopiyky`); від'ємне/не число — без межі; від > до — міняються місцями |
| `in_stock` | лише `1` |
| `badge` | `promo` \| `new` \| `hit` |
| `sort` | `popular` (за замовчуванням) \| `price_asc` \| `price_desc` \| `new` |
| `page` | ціле ≥ 1; не число, 0 чи від'ємне → 1 |

- Невідомі значення будь-якого параметра ігноруються (не помилка).
- `?page` більше за кількість сторінок → 404 (`assertPageExists`); але `page=1` з нулем
  товарів — порожній стан, а не 404.
- `toSearchParams` — зворотно: значення за замовчуванням не пишуться, порядок сталий
  (однакові фільтри → однаковий URL), `q` — першим. `hasActiveFilters` — запит, сортування й
  сторінка фільтрами не вважаються; `activeFilterCount` — для кнопки «Фільтри (N)».

## Відбір і сортування ← `src/lib/catalog/where.ts`

- `buildProductsWhere` — завжди `PUBLISHED` + категорія з нащадками + фільтри: тварина/бренд
  за `animals.slug`/`brand.slug`, ціна — за `minPriceKopiyky`, наявність — `inStock`; є `q` —
  умова пошуку `buildSearchWhere` (не фасет: лічильники рахуються серед знайденого, `search.md`).
- `badge=promo` — бейдж `promo` **або** `hasDiscount`: закреслена ціна на картці завжди
  означає, що товар є в «Акціях». Інші бейджі — лише `badges contains`.
- `catalogSort`: `popular` → `-sortWeight`, `-updatedAt`; `price_asc`/`price_desc` →
  `minPriceKopiyky`; `new` → `-createdAt`. Наприкінці завжди `id` — сталий порядок між
  сторінками пагінації.
- `CATALOG_PAGE_SIZE` = 24 (`src/lib/queries/catalog.ts`).

## Дані сторінки ← `getCatalogData` у `src/lib/queries/catalog.ts`

- Запити до `products` (4 на сторінку, 3 на сторінці тварини):
  1. сторінка товарів (`PRODUCT_CARD_SELECT`/`POPULATE`, `toProductCard` з деревом категорій;
     кеш `catalog:products` тегований і `categories` — іконка заглушки фото);
  2. легкі рядки (`brand`, `animals`, `category` — лише id) з усіма фільтрами, крім бренду —
     лічильники брендів;
  3. те саме без фільтра тварини — лічильники тварин (на сторінці тварини не робиться);
  4. рядки присутності — без фільтрів користувача (лише категорія й тварина сторінки): з них
     чипи/плитки підкатегорій (`childrenWithProducts`), тож чипи не зникають від вибору бренду.
- Плюс кешовані довідники: дерево категорій (`getCategoryTree`, будується в пам'яті —
  `src/lib/catalog/categoryTree.ts`), бренди (`getBrandOptions`), тварини (`getAnimalOptions`
  поверх `getAnimals`).
- Фасети рахуються **в пам'яті** (`src/lib/catalog/facets.ts`), а не N запитами `count`.
  Межа масштабу — сотні товарів; на тисячах переходити на агрегацію в SQL.
- Опція з нулем товарів ховається, крім уже вибраної (інакше її не зняти). Бренди — за
  кількістю, далі за назвою; тварини — у порядку CMS. Видно `BRANDS_VISIBLE` = 5 брендів
  до «Показати всі» (вибрані видно завжди).
- Кеш: ключі `catalog:categories` (тег `categories`), `catalog:brands` (`brands`),
  `catalog:products` і `catalog:facets` (`products`, `brands`, `animals` — картка показує
  бренд, `where` фільтрує за slug бренду й тварини).
- **Запити з ціною (`price_from`/`price_to`) чи пошуковим `q` не кешуються** — йдуть у БД напряму
  (`byCacheability`): довільне значення в URL інакше роздувало б кеш без меж. Рядки присутності
  кешуються завжди. Індекс артикулів для пошуку — `getSkuIndex` (`catalog:sku-index`, `search.md`).

## Клієнтський стан ← `src/components/catalog/CatalogState.tsx`

- `CatalogStateProvider` тримає оптимістичний стан (`useOptimistic`) для панелі фільтрів
  (десктоп і в діалозі), сортування (`SortSelect`), «Фільтри (N)», чипів активних фільтрів
  і пагінації (`ResultsNav.tsx`). Кожна дія будується від накопиченого стану — два швидкі
  кліки не затирають один одного; «×» на чипі до відповіді сервера не губить щойно вибране.
- `update(patch)` — будь-яка зміна скидає `page` на 1; `router.push` (не `replace`, `scroll: false`)
  — «назад» у браузері повертає попередній стан фільтрів.
- Ціна (`PriceRange` у `CatalogFilters.tsx`) застосовується через 500 мс після введення
  (`PRICE_DEBOUNCE_MS`), по Enter або при виході з поля; зміна URL ззовні (чип, «Скинути»,
  «назад») оновлює поля без перемонтування.
- «Скинути» і «Скинути фільтри» в порожньому стані — посилання на `resetHref` `CatalogView`
  (за замовчуванням `basePath` без query; у пошуку — зі збереженим `?q`).
- Мобільна панель (< 1024px) — нативний `<dialog>` з `showModal()` (`FiltersDialog.tsx`):
  фокус усередині, Esc і клік по затемненню закривають.
- Порожній стан: з фільтрами — «За цими фільтрами товарів немає» + «Скинути фільтри»;
  без — «Тут поки немає товарів»; кнопка дзвінка — якщо в налаштуваннях є телефон. Проп
  `emptyState` (пошук) — свій стан при нулі **без** фільтрів: лише крихти, заголовок і він, без
  панелі фільтрів. `title` — `ReactNode`. Кількість біля заголовка (`CatalogHeading`,
  `productsCount`) — лише при `total > 0`: «0 товарів» над порожнім станом нічого не додає.
- `CategoryTiles` (`Subnav.tsx`; сторінка тварини, порожній пошук): `compact` — дрібніші плитки,
  на мобільному 3 в ряд і лише перші 6 (`COMPACT_MOBILE_LIMIT`); `labelledBy` — id заголовка
  для `aria-labelledby` (без нього `aria-label="Категорії"`).

## SEO ← `src/lib/catalog/seo.ts`, `catalogMetadata` у `shared.ts`

- title — «{name} — купити в Запоріжжі | My Pets Shop»; description — шаблон з `name`.
- canonical — шлях сторінки без фільтрів, для `page > 1` — `?page=N`.
- З фільтрами чи нестандартним сортуванням — `robots: pageRobots({ index: false, follow: true })`
  (`noindex, follow`; при вимкненій індексації — `noindex, nofollow`, `seo.md`).
- `openGraph` — `pageOpenGraph` з title, description і canonical (`seo.md`).
- JSON-LD `BreadcrumbList` — у `Breadcrumbs.tsx` (абсолютні URL через `absoluteUrl`, виводить
  спільний `JsonLd`); останній пункт крихт — без посилання.
- Невідома категорія/тварина: `generateMetadata` повертає `{}`, 404 віддає сама сторінка.
- `robots.txt`, `sitemap.xml`, вимикач індексації — `seo.md`.

## Адреса сайту ← `src/lib/siteUrl.ts`

- `SITE_URL` — серверна змінна (без `NEXT_PUBLIC_`), читається в рантаймі; кінцеві `/`
  обрізаються. Використовується в `metadataBase` (`src/app/(frontend)/layout.tsx`) — відносні
  canonical стають абсолютними — і в `absoluteUrl` (JSON-LD, sitemap, robots.txt).
- Не задано — `http://localhost:3000`; у продакшені — `console.warn`, але не під час
  `next build` (`NEXT_PHASE`), бо там змінна навмисно може бути відсутня. У продакшені `SITE_URL`
  без `https://` (і незаданий) зупиняє старт (`startupChecks`, виняток — `ALLOW_INSECURE_SITE_URL=1`); `SITE_URL` також у `csrf`/`cors` і посиланні
  листа відновлення пароля — `staff-auth-security.md`.

## Тексти ← `src/config/catalog.ts`, `src/lib/catalog/text.ts`

- `sortLabels`, `unitLabels`, `badgeLabels` (чипи «Акції»/«Новинки» — сюди ведуть
  `/catalog?badge=promo|new` з головної), `animalPageTitles`.
- `productsCount` / `pluralUk` — «1 товар / 2 товари / 5 товарів»; `paginationItems` —
  перша, остання й сусіди поточної, пропуск в одну сторінку показується числом, а не «…».
