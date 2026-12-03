---
paths:
  - "src/lib/catalog/search*.ts"
  - "src/app/(frontend)/search/**"
  - "src/components/HeaderSearch.tsx"
  - "src/components/catalog/SearchNoResults.tsx"
---

# Пошук товарів: `/search?q=…`, поле в шапці

Фільтри, фасети, кеш і `CatalogView` — `catalog-pages.md`. Шапка — `home-and-cache.md`.
UI — `docs/design-system.md` (макет `#artboard-Search`).

## Запит і слова ← `src/lib/catalog/search.ts` (чисті функції, тести — `search.test.ts`)

- `cleanQuery(raw)` — запит для показу й URL: пробіли схлопнуті, обрізаний до `QUERY_MAX` = 100
  (у полі шапки `maxLength` той самий). Зміст перевіряється **після** обрізання: якщо
  `normalizeQuery` дає порожньо (лише `%`, `_`, пробіли…) — `null`, шукати нічого.
- `normalizeQuery` — для порівняння: нижній регістр; апострофи `’ ʼ \` ‘` → `'`; `%` `_` `\`
  прибираються (у `like` це шаблони — «50%» не має знаходити все); російські `ё`/`ы`/`э` → `е`/`и`/`е`.
- `queryTerms(q)` — слова від 2 літер, без стоп-слів (`STOPWORDS`: «для», «та», «на», «від»,
  «до», «під», «без», «або», «із», «зі»), без дублікатів, не більше 6 (`MAX_TERMS`). Запит лише
  зі стоп-слів чи однолітерних — шукаються ті, що є, а не нічого.
- `stem(word)` — відрізає найдовше закінчення з `ENDINGS`, якщо лишається ≥ 3 літер (`MIN_STEM`):
  «котів», «кота» → «кот», «пес» — як є. Слово з латиницею чи цифрами (бренд, артикул) — без змін.
- `buildSearchWhere(terms)` — `and` по словах; кожне слово — `or`: основа в `title` чи
  `brand.name` (`like`; апостроф у шаблоні → `_`, бо в назві з адмінки він може бути будь-яким),
  слово цілком — у `sku` чи `variants.sku`. Без слів — `null`.
- Умову додає `buildProductsWhere` (`where.ts`), тож пошук — той самий каталог: фільтри,
  сортування, пагінація; лічильники брендів і тварин рахуються лише серед знайденого.
- `queryTitle(q)` — для заголовка й порожнього стану: понад `QUERY_TITLE_MAX` = 60 символів —
  обрізаний з «…».
- **Обмеження (свідомі):** без повнотекстового пошуку й релевантності (порядок — звичайне
  сортування каталогу); чергування голосних у корені («кіт»/«котів») не зводиться; Payload `like`
  на Postgres — `ILIKE '%…%'`.

## Точний артикул → товар

- `normalizeSku` — без регістру, пробілів, дефісів і тире, `_`: «pm 0001» = «PM-0001».
- `buildSkuIndex(products)` — нормалізований артикул товару й кожного фасування → `{ slug, pack }`;
  при збігу лишається перший. `skuRedirect(q, index)` → `/product/<slug>`, для фасування —
  `?pack=<артикул фасування>`; не артикул — `null`.
- Індекс — `getSkuIndex` (`src/lib/queries/catalog.ts`): усі опубліковані товари (`select`
  `slug`, `sku`, `variants.sku`), кеш `catalog:sku-index`, тег `products`.

## Сторінка ← `src/app/(frontend)/search/page.tsx`

- `readFilters(searchParams, { withQuery: true })` — `?q` читається лише тут; на каталозі,
  категоріях і тваринах `q` = `null`. Сторінка й `generateMetadata` — `await connection()`.
- Без запиту (чи `cleanQuery` → `null`) → `redirect("/catalog")`; точний артикул → `redirect` на товар.
- Дані: `getCatalogData` без категорії й тварини, `getSite`, `getQuickCategories` (`home.ts`) — паралельно.
  Запити з `q` не кешуються (`byCacheability`, `catalog-pages.md`).
- H1 — «Пошук: «{запит}»»; крихти «Головна › Пошук»; `resetHref` = `/search?q=…` — «Скинути
  фільтри» прибирає фільтри й сортування, але не запит (`toSearchParams` пише `q` першим).
- Нуль товарів **без фільтрів** → `emptyState` = `SearchNoResults` замість панелі фільтрів і сітки:
  поради, «Перейти в каталог», рожева плашка з телефоном (лише якщо телефон задано), плитки
  швидких категорій (`CategoryTiles compact`). З фільтрами — звичайний порожній стан каталогу.
- SEO: title «Пошук: {queryTitle} | My Pets Shop», `robots: noindex, follow`, без canonical.
- `search` — у `RESERVED_TOP_LEVEL_SLUGS` (`catalog-pages.md`).

## Поле в шапці ← `src/components/HeaderSearch.tsx` (клієнтський)

- Звичайна GET-форма `action="/search"`, поле `name="q"` — працює й без JS.
- Показує поточний запит лише на `/search` (`usePathname` + `useSearchParams`); `key` = запит —
  новий запит з адреси («назад», інший пошук) перезаписує набране.
- **Без `Suspense` навмисно:** layout динамічний (`connection()`), тож поле рендериться на сервері
  вже з запитом. Із `Suspense` сервер віддав би порожню заглушку.
- `required`, `maxLength={QUERY_MAX}`, `enterKeyHint="search"`; запит із самих пробілів не
  відправляється (`required` їх не ловить) — поле очищається й отримує фокус.
- «×» (`aria-label="Очистити запит"`) видно, коли поле не порожнє; ціль дотику 44px; вбудована
  кнопка `type="search"` схована.
