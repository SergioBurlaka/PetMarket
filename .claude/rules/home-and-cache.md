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
  - "src/components/ProductCard.tsx"
  - "src/components/BestSellers.tsx"
  - "src/components/ProductImage.tsx"
  - "src/components/badges.ts"
  - "src/components/Header.tsx"
  - "src/components/Hero.tsx"
  - "src/components/Sections.tsx"
---

# Головна сторінка, шапка й підвал, кеш і ревалідація

Колекції й поля — `catalog.md`. Сторінки каталогу — `catalog-pages.md`. UI і токени — `docs/design-system.md`.

## Спільні дані сайту ← `src/lib/queries/site.ts`

- Кешовані getter-и: `getSite` (global `siteSettings` → `SiteView`, включно з `seller` —
  `text-pages.md`; тег `site-settings`),
  `getStores` (тег `stores`), `getAnimals` (усі тварини за `order` — меню, `/[animal]`,
  фільтр каталогу; тег `animals`).
- `getSiteChrome()` — `site`, `stores`, `storesHours` (`commonHours`) для шапки й підвалу.
- `site.phone` — `{ label, href, e164 }`: `label` — `formatPhone` («+380 96 179 33 26», `src/lib/phone.ts`),
  `href` — `telHref` (`tel:+380…`), `e164` — `normalizePhone` (JSON-LD); не розпізнано — `null`.
- `StoreView` (`getStores`) має й `phone` (E.164 через `normalizePhone`, інакше `null`) і `geo`
  (`{ lat, lng }`, лише коли задано обидва) — для JSON-LD `PetStore` (`seo.md`).
  Функції телефону (`formatPhone`, `normalizePhone`) — `shared-lib.md`.
- Сайт читає дані як відвідувач: `overrideAccess: false` (константа `AS_VISITOR` тут же) —
  застосовуються доступи колекцій. Статус товару все одно фільтрується явно в `where`.

## Дані головної ← `src/lib/queries/home.ts`

- `getHomeData()` паралельно збирає блоки: `promos`, `instagram` і `phone` (з `getSite`; `phone` — для
  JSON-LD), `animals`,
  `categories`, `hits`, `stores`, `brands`. Кожен блок — окремий кешований getter через
  Local API Payload.
- Плитки категорій — `getQuickCategories()` (і в порожньому пошуку, `search.md`): повний шлях
  (`categoryHref` з дерева `getCategoryTree`, `src/lib/catalog/categoryTree.ts`) — плиткою може
  бути й підкатегорія; тварини — на `/<slug>`.
- Умови відбору — `src/lib/queries/filters.ts` (окремо, щоб тестувати без БД):
  `PUBLISHED`; `HOME_HITS_WHERE` — опубліковані з бейджем `hit` (сортування `-updatedAt`);
  `HOME_CATEGORIES_WHERE` — `showOnHome: true` (сортування `order`); там же
  `similarProductsWhere` для «Схожих товарів» (`product-page.md`), `favoritesWhere` (`favorites.md`).
- Ліміти — `HOME_LIMITS` у `src/config/home.ts`: категорії 8, хіти 8, бренди 12.
- Запити беруть лише потрібні поля (`select` / `populate`); для фото в `populate` потрібен
  `filename` — без нього Payload не збирає `url` розміру. Поля картки товару — спільні
  `PRODUCT_CARD_SELECT` / `PRODUCT_CARD_POPULATE` (`src/lib/queries/productCard.ts`) для
  головної й каталогу.
- Getter повертає прості view-моделі (результат серіалізується в JSON), не документи Payload.

## View-моделі

- `src/lib/productView.ts` — `toProductCard` → `ProductCardView`:
  - ціна (`productPrice`): з фасуваннями — «від» найдешевшого; на вагу — «₴/кг»; інакше «₴».
    Стара ціна — лише якщо більша за поточну;
  - наявність — `isInStock` з `src/lib/productDerived.ts` (правило — `catalog.md`, «Похідні поля»);
  - бейдж (`productBadge`), один за пріоритетом: `promo` (текст `promoLabel` або «Акція») →
    `new` → `hit`; товар на вагу (`unit: "kg"`) **без фасувань** без них — «На вагу» (з фасуваннями
    товар продається фасуваннями, бейдж ввів би в оману);
  - фото — перше з розміром `card`, інакше `null` (плейсхолдер);
  - `action: CardAction` (`cardAction`): є фасування → `packs` (пріоритет над вагою, як на сторінці
    товару); інакше `unit: "kg"` → `weight`; інакше `add`;
  - `quickAdd` (`sku`, `slug`, ціна) — лише при `action === "add"`; для фасувань і ваги — `null`
    (потрібен вибір на сторінці товару). Тому `PRODUCT_CARD_SELECT` містить `sku`.
- `src/lib/homeView.ts`: `telHref` (номер у будь-якому записі → `tel:+380…` через
  `normalizePhone` з `src/lib/phone.ts`, нерозпізнаний — `null`), `instagramHandle` (лише `https:` і `instagram.com` чи його піддомен, інакше `null`),
  `storeRouteUrl` (Google Maps за `lat`/`lng`, інакше за адресою), `hitFilters` («Усі» +
  тварини, для яких є хіти; підписи — `hitFilterLabels`), `commonHours` (спільний графік
  магазинів для підвалу або `null`), `toneAt` (ротація фонів pink → lavender → powder),
  `trimToFullRows(items, perRow)` (лише повні ряди: 7 при 4 в ряду → 4; менше одного ряду — усе),
  `hideOnThreeCols(index, count)` (чи ховати картку на 3 колонках md…xl: індекс ≥ `floor(count / 3) * 3`,
  тож 4 → 3, 8 → 6; `count` < 3 — нічого; компонент додає `md:max-xl:hidden`).
- Іконки з CMS — рядки; `iconOr(name, fallback)` (`src/components/Icon.tsx`, через `isIconName`):
  невідома → запасна (`box` для категорій, `star` для тварин).
- `formatPrice` (`src/lib/format.ts`) приймає лише копійки (`number`), конвертує через `kopiykyToUah`;
  `formatUah` — те саме без «₴». Цілі гривні — без копійок («689 ₴»), дробові — завжди з двома
  знаками («109,50 ₴»).
- `bindUnits` (`src/lib/format.ts`) — нерозривний пробіл між числом і одиницею
  (`кг|мл|см|мм|шт|г|л|м`, після якої нема літери чи цифри: «1,5 кг», але не «5 гр»), щоб «кг» не
  переносилось окремо від числа. Лише для показу: назва в `ProductCard`, H1 і фасування на сторінці
  товару, текст `CartToast`; дані, SEO, JSON-LD і `title` у кошику — без нього.

## Статичні тексти ← `src/config/home.ts`

Те, що не редагується в адмінці: `HOME_LIMITS`, `HITS_PER_ROW` (4), `sidebarExtras` (Акції, Новинки),
`hitFilterLabels`, `benefits`, `footerColumns`.

## Layout і сторінка ← `src/app/(frontend)/layout.tsx`, `src/app/(frontend)/page.tsx`

- Шапка (`Header`) і підвал (`Footer` з `Sections.tsx`) — у layout, дані — `getSiteChrome()`.
  Layout і головна викликають `await connection()` — рендер динамічний: не пре-рендериться
  на build (build без БД), дані на запиті беруться з кешу.
- Layout (`generateMetadata`) задає `metadataBase` з `SITE_URL` (`catalog-pages.md`) і метадані за
  замовчуванням; індексація, Open Graph, JSON-LD головної — `seo.md`.
- Блоки з порожніми даними ховаються: хіти (`page.tsx`), промо й плитки категорій (`Hero`),
  магазини, бренди, Instagram (`Sections.tsx`), верхня смуга й телефон (`Header`).
- «Акції тижня» (`Hero`) сусідній блок розтягує по висоті: вміст зверху (`gap-5`), донизу
  притиснута лише «Усі акції» (`mt-auto`). Бренди (`Brands`, `Sections.tsx`) — `flex flex-wrap
  justify-center`, ширина плитки як колонка сітки (2 → `sm` 3 → `lg` 6 у ряд, проміжок 12px):
  неповний ряд стоїть по центру.
- `Stores` (`Sections.tsx`) має проп `title`: за замовчуванням «Наші магазини в Запоріжжі» (головна);
  текстові сторінки передають свій (`text-pages.md`).
- Нижній рядок підвалу (`Footer`, дані продавця — `site.seller` з layout): ліворуч «© {рік} My Pets
  Shop» і, якщо `sellerLine` не `null`, « · {продавець}»; праворуч посилання «Політика
  конфіденційності» → `/privacy`, «Публічна оферта» → `/terms`, «Вхід для персоналу» (`staff-access.md`).
- «Хіти» (`src/components/BestSellers.tsx`, клієнтський): сітка як у каталозі — `grid-cols-2` →
  `md:grid-cols-3` → `xl:grid-cols-4`, тож картка однакової ширини скрізь. Вкладки тварин
  фільтрують на клієнті, потім `trimToFullRows(…, HITS_PER_ROW)` — лише повні ряди по 4 (менше
  4 — усе); на 3 колонках неповний останній ряд ховається (`hideOnThreeCols`: 8 → 6). Обрізка
  після фільтра, тож при кількості хітів, не кратній 4, вкладка тварини може показати хіт, якого
  не видно в «Усі» — рішення користувача: вкладка — фільтр по всіх хітах, це не баг. Підказка менеджеру — в `admin.description` поля
  `badges` (`catalog.md`). Фон картки (`toneAt`) — за позицією в повному списку. Картки отримують
  `hideHitBadge`: у блоці хітів бейдж «Хіт» нічого не розрізняє (акція й новинка лишаються).
  Вкладки — `h-10`, на сенсорному екрані `pointer-coarse:h-11` (44 px).
- У шапці — `CartButton` (клієнтський): лічильник позицій і сума кошика з localStorage, посилання
  на `/cart`; до гідратації — порожній стан «Кошик». Серце — `FavoritesButton` з лічильником (`favorites.md`). Пошук — `HeaderSearch` (`search.md`).
- Шапка < 1024px — сітка на 3 колонки, два ряди: логотип (2 колонки) + «Обране»/«Кошик» праворуч;
  «Каталог» + пошук на решту ширини. < 640px «Каталог» — лише іконка 48px (перша колонка `3rem`),
  `Logo` і `CartButton` (лише іконка з лічильником, без суми) менші; від `sm` — «Каталог» з текстом
  (колонка `auto`), логотип 52px, кошик із сумою. Від `lg` — один ряд (flex, порядок — `order-*`).
  «Каталог» — посилання на `/catalog`.
- Layout містить `CartToast` — один тост «Додано в кошик» на сайт (`aria-live="polite"`, 4 с,
  посилання «Перейти в кошик»). Кошик — `cart.md`, обране — `favorites.md`.
- Увесь вміст `body` обгорнутий у `StaffProvider`; над `Header` — `StaffBar` (клієнтська смужка
  персоналу). Сервер сесію не читає — layout і сторінки однакові для всіх. Сторінки (головна,
  товар, категорія, тварина, текстові сторінки) рендерять маркер `StaffEditTarget` — `staff-access.md`.

## Картка товару ← `src/components/ProductCard.tsx`

- Спільна для «Хітів» головної (`BestSellers`), сітки каталогу й «Схожих товарів»; клієнтська.
  Приймає `ProductCardView`, `tone` (фон квадрата) і `imageSizes` (`sizes` для `next/image`).
- Фото — спільний `ProductImage` (`src/components/ProductImage.tsx`; і в галереї сторінки товару):
  відступ (`inset-[12%]` у картці, `inset-[10%]` на сторінці), `object-contain` і
  `mix-blend-multiply` — білий фон пекшоту зливається з кольором квадрата. Кольори бейджа —
  `badgeClass` (`src/components/badges.ts`).
- В наявності — «В наявності» (`text-success`); інакше «Під замовлення».
- Кнопка за `action`: `add` (є `quickAdd`) — кнопка «У кошик» (navy) чи «Замовити» (lavender,
  нема в наявності), додає 1 шт у кошик (`preorder`, якщо нема в наявності). `weight` / `packs` —
  посилання на сторінку товару «Обрати вагу →» / «Обрати фасування →», контурне (`chooseClass`:
  `border-[1.5px] border-navy bg-white text-navy`), щоб не плутати з «У кошик», яка справді кладе
  в кошик. У картці вужчій за 11rem (`@max-[11rem]`, телефон) фасування — «Фасування →»;
  `aria-label` завжди повний: «{Обрати вагу|Обрати фасування}: {назва}».
- Проп `hideHitBadge` ховає лише бейдж `hit` (передає `BestSellers`).
- «Обране» — `FavoriteButton` (`variant="card"`).
- Картки в ряду сітки однакові: рядок бренду є завжди (`min-h-5`, `truncate`; без бренду —
  порожній), назва — `line-clamp-2` з повною назвою в атрибуті `title` посилання.
- **Уся картка клікабельна (stretched link).** Справжнє посилання одне — назва
  `<Link data-card-link>`; її `::after` (`absolute inset-0 rounded-3xl`) накриває весь
  `article` (`relative`). `overflow: hidden` від `line-clamp` на `h3` його не обрізає, бо
  контейнер псевдоелемента — `article`, а не `h3`: не додавати `position`/`transform`/`filter`
  посиланню, `h3` і блоку між ними.
- Кнопки над накладкою: `FavoriteButton` варіант `card` має `z-10`, кнопка «У кошик» /
  посилання-кнопка на вагу чи фасування (обидві від `BUTTON_BASE`) — `relative z-10`. Новий інтерактивний елемент
  у картці — теж `relative z-10`; не вкладати `a`/`button` у посилання і не вішати `onClick` на
  `article` (Ctrl/Cmd/середній клік працюють завдяки справжньому посиланню).
- `FavoriteButton` стоїть у DOM після назви (`absolute` відносно `article`, у куті фото) —
  порядок Tab: назва → «Обране» → кошик.
- Фокус: рамка навколо всієї картки — `CARD_FOCUS` на `article`
  (`has-[a[data-card-link]:focus-visible]:outline-2 / outline-offset-4 / outline-navy`);
  у посилання `focus-visible:outline-none`.
- Наведення: `group` на `article`; обгортка фото — `group-hover:scale-[1.03]`,
  `transition-transform duration-200`, вимкнено під `motion-reduce`; назва `group-hover:text-navy`.
  Масштаб — на обгортці в картці, не в `ProductImage` (галерея сторінки товару не зачеплена).
- Відоме обмеження (рішення користувача): текст картки не виділяється звичайним перетягуванням
  мишею (накладка починає drag посилання) — Alt+перетягування в Chromium/Firefox або Ctrl+A;
  повний текст є на сторінці товару.
- Блок ціни залежить від ширини **картки** й виду кнопки, а не екрана чи довжини ціни: `@container`
  на `article`, пороги — `PRICE_ROW`. Вужча за поріг — ціна зверху, кнопка під нею
  (`w-full justify-center`); від порогу — ціна ліворуч, кнопка праворуч (`w-auto`, `items-end`).
  Поріг: `16rem` для «У кошик» / «Замовити» / «Обрати вагу», `19.5rem` для фасувань («Обрати
  фасування →» ~186 px поруч із «від 329 ₴»). 16rem — рішення користувача, не знижувати: у ~230 px
  «від 329 ₴» і «У кошик» в один рядок не вміщаються; у каталозі на 1366 px ціна над кнопкою —
  навмисно. Через окремий поріг в одному ряду картка з фасуваннями може мати ціну над кнопкою, а
  сусідні — ліворуч (рішення користувача); кнопки все одно притиснуті донизу. Класи `PRICE_ROW` —
  повністю літеральні (Tailwind знаходить класи лише так).
- Не давати картці `contain: paint` чи `overflow-hidden` — обріжуть рамку фокусу (`outline-offset-4`).
- `h-full` на картці й `mt-auto` у блоці ціни — кнопки в ряду сітки на одному рівні; рядок старої
  ціни є завжди (`min-h-5`, без знижки — порожній), тож ціни в ряду теж на одній лінії.

## Кешування ← `src/lib/cache.ts`

- **Кеш — лише через `src/lib/cache.ts`.** Запити в `src/lib/queries/` і хуки Payload
  не викликають `unstable_cache` / `revalidateTag` напряму (вимога користувача).
- `cached(fn, tags, key, { revalidateSeconds? })` — обгортка `unstable_cache`; `key` явний і унікальний
  (`"home:hits"`), бо імена функцій у продакшн-збірці мінімізуються. `revalidateSeconds` — власний
  строк для даних не з Payload (без нього — `SAFETY_REVALIDATE_SECONDS`). Кинута помилка не
  кешується — так модулі відмовляються кешувати порожні чи неповні відповіді.
- `invalidate(tags)` — `revalidateTag(tag, { expire: 0 })`: наступний запит бачить нові дані.
  Поза запитом Next (`payload run`, скрипти) `revalidateTag` кидає помилку — `invalidate`
  лише пише `console.warn`.
- `TAGS` — один тег на колекцію/global: `products`, `categories`, `animals`, `brands`,
  `stores`, `site-settings`, `pages`; плюс `nova-poshta` (`TAGS.novaPoshta`) — довідники НП, не з Payload,
  живуть за власними строками (`nova-poshta.md`).
- Страхувальний строк `SAFETY_REVALIDATE_SECONDS` = 3600: хук Payload спрацьовує ще всередині
  транзакції, тож запит між скиданням і комітом може покласти в кеш старі дані — вони
  проживуть не довше години.
- **Новий getter тегувати всіма колекціями, які він читає, включно з `populate`**
  (напр. `getHits` — `products`, `brands`, `animals`). Ключі: `home:*`, `site:*`
  (`site.ts`), `catalog:*` (`catalog-pages.md`), `pages:*` (`text-pages.md`), `product:*` (`product-page.md`), `sitemap:*` (`seo.md`), `np:*` (`nova-poshta.md`).
- **Технічний борг:** перехід на "use cache" + cacheTag, коли Payload офіційно підтримає
  cacheComponents, змінюється лише `src/lib/cache.ts`.

## Ревалідація ← `src/hooks/revalidate.ts`

- `revalidateCollection(tags)` — `afterChange` + `afterDelete`; `revalidateGlobal(tags)` —
  `afterChange`. Обидва викликають `invalidate`.
- Підключено: `products`, `categories`, `animals`, `brands`, `stores`, `pages` — свій тег;
  `media` → `products` + `brands` (фото карток і логотипи); global `siteSettings` → `site-settings`.
  У `products` хук іде після `logStockMovements`.
- `context: DISABLE_REVALIDATE` (`{ disableRevalidate: true }`) в операції вимикає скидання —
  так робить seed.
- Gotcha: зміни в БД повз Payload API або з `disableRevalidate` (seed при запущеному сервері)
  кеш не скидають — сайт оновиться за годину (страхувальний строк) або одразу після
  будь-якого збереження в адмінці відповідної колекції.
