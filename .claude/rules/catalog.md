---
paths:
  - "src/collections/Products/**"
  - "src/collections/Categories.ts"
  - "src/collections/Animals.ts"
  - "src/collections/Brands.ts"
  - "src/collections/Media.ts"
  - "src/collections/Stores.ts"
  - "src/globals/SiteSettings.ts"
  - "src/fields/**"
  - "src/lib/slugify*.ts"
  - "src/lib/skus*.ts"
  - "src/lib/money*.ts"
  - "src/lib/productDerived*.ts"
---

# Каталог (товари, категорії, тварини, бренди, магазини, налаштування сайту)

Доступи до колекцій — `cms-access.md`. Залишки й журнал складу — `inventory.md`.
Сторінки каталогу на сайті (маршрути, фільтри, SEO) — `catalog-pages.md`.

## Колекції

- `products` ← `src/collections/Products/index.ts`: `title`, `slug`, `status`
  (`draft` за замовчуванням | `published`), `sku` (required, unique), `barcode`, `brand`,
  `category` (required, одна, `maxDepth: 0` — у відповіді завжди лише id, навіть на `depth: 1`:
  сайт бере назви, шлях та іконку з кешованого дерева `getCategoryTree`, а підстановка коштувала б
  окремого запиту), `animals` (hasMany), `images` (upload → `media`, hasMany),
  `description` (richText), `composition`, `unit`, ціни, `minGrams`/`stepGrams`,
  `stockQuantity`, `variants`, `badges` (`hit` | `new` | `promo`), `promoLabel`, `seo.title`/`seo.description`.
  Адмін-пошук — за `title`, `sku`, `barcode`. Підказка в `badges`: «На головній хіти показуються
  рядами по 4 — відмічайте 4 або 8 товарів» (головна показує лише повні ряди, `home-and-cache.md`).
  Похідні поля для каталогу — див. «Похідні поля» нижче.
- `categories` — дерево через `parent` (не може бути батьком сама собі — `filterOptions`);
  плагін `nestedDocsPlugin` додає `breadcrumbs` з повним шляхом («Наповнювачі › Силікагелеві»),
  URL — склеєні slug предків. ← `src/collections/Categories.ts`, `src/payload.config.ts`
  Для плиток головної: `showOnHome` (checkbox, за замовчуванням `false`) — до 8 плиток за
  `order`; `shortName` — підпис плитки, порожньо — `name` (див. `home-and-cache.md`).
- `animals` — окремий від категорії вимір: товар може підходити кільком тваринам.
  `icon` у `animals`/`categories` — ім'я іконки з `src/components/Icon.tsx`. Іконка категорії
  першого рівня — це й заглушка фото її товарів (`product-card.md`).
- `brands` (`name`, `slug`, `logo`), `stores` (офлайн-магазини для самовивозу: адреса,
  графік, телефон, `lat`/`lng`, необов'язкове `photo` — upload → `media`; залишків не
  зберігають — склад спільний).
- `media` — лише `image/*`, `alt` обов'язковий; розміри `thumbnail` 300, `card` 600, `full` 1200
  (webp). Файли лежать у `/media/` (у `.gitignore`), віддаються Payload з
  `/api/media/file/…` — цей шлях дозволено для `next/image` (`images.localPatterns` у `next.config.ts`).
- `siteSettings` (global, група адмінки «Сайт»): `phone`, `topBarText`, `instagramUrl`,
  `heroImage` (необов'язкове upload → `media`, права половина банера головної), collapsible
  «Продавець» (`sellerName`, `sellerTaxId`, `sellerAddress`, `sellerEmail` — `text-pages.md`),
  `weeklyPromos[]` (`label`, `badge`, `accent`: `navy` | `coral`).
- `products`, `categories`, `animals` (і `pages`, `text-pages.md`) мають `admin.preview` — кнопка «Переглянути» веде на
  сторінку сайту (у чернетки товару її нема); адреси — `src/lib/sitePreview.ts`, `staff-access.md`.
- Кожна з цих колекцій (і `siteSettings`) має хуки ревалідації кешу сайту
  (`revalidateCollection` / `revalidateGlobal`, `src/hooks/revalidate.ts`) — див. `home-and-cache.md`.

## Ціни й одиниці

- Гроші — цілі копійки. Поля цін створює `kopiykyField` (`src/fields/index.ts`): `number`,
  `min: 0`, валідація `Number.isInteger`. Конвертація — `uahToKopiyky` / `kopiykyToUah`
  (`src/lib/money.ts`, кидають `RangeError` на нецілі/нескінченні).
- `unit`: `piece` (поштучно) | `kg` (на вагу). Для `kg` `priceKopiyky` — ціна за 1 кг,
  `minGrams` (за замовчуванням `DEFAULT_MIN_GRAMS` = 50, не менше `MIN_WEIGHT_GRAMS` = 50 —
  `min` поля, підказка «Не менше 50 г.») і `stepGrams` (за замовчуванням 10, підказка «зазвичай 10» —
  рішення власників) показуються лише для `kg`. Сервер скрізь бере `effectiveMinGrams(minGrams)`
  (`src/lib/productDerived.ts`): порожнє — 50, менше 50 (записане повз валідацію) — 50.
  Більший мінімум (напр. 200 г) менеджер задає в товарі сам; seed явних `minGrams` не пише.
  Правила ваги на сайті — `product-page.md`.
- `oldPriceKopiyky` — закреслена ціна під час акції.

## Похідні поля товару ← `src/lib/productDerived.ts`

- `minPriceKopiyky`, `inStock`, `hasDiscount`, `sortWeight` зберігаються в документі, щоб
  каталог фільтрував і сортував за ними в SQL. В адмінці — read-only, у згорнутій групі
  сайдбару «Для каталогу (рахується автоматично)»; індекси — на всіх, крім `hasDiscount`.
- Рахує хук `setDerivedFields` (`beforeChange`, `src/collections/Products/hooks/setDerivedFields.ts`)
  через `deriveProductFields`; при частковому оновленні відсутні поля бере з `originalDoc`.
  - `minPriceKopiyky` — найменша ціна фасувань, якщо вони є, інакше `priceKopiyky` (на вагу — за 1 кг);
  - `inStock` — `isInStock`: є фасування із залишком; на вагу — залишку (г) вистачає на
    `effectiveMinGrams(minGrams)`; поштучно — > 0. Ту саму функцію
    бере картка товару (`toProductCard`) і сторінка товару (`productSale`);
  - `hasDiscount` — стара ціна більша за поточну (товару або хоч одного фасування);
  - `sortWeight` — 1 для бейджа `hit`, інакше 0 (сортування «Спочатку популярні»).
- Gotcha: зміни повз Payload API (прямий SQL) поля не перераховують. Міграція, що їх додала,
  робить бекфіл тими самими правилами (див. `db-and-seed.md`).

## Фасування (`variants`)

- Рядок: `label` («400 г»), `sku` (required), `priceKopiyky`, `oldPriceKopiyky`, `stockQuantity`,
  `packAmount` (необов'язкове, ≥ 1: обсяг у г або мл, 2 кг = 2000) і `packUnit` (`g` за
  замовчуванням | `ml`) — для ціни «… ₴ за кг / л» на сторінці товару; без `packAmount` вона не показується.
- Якщо варіанти є — ціна й залишок беруться з них, а не з полів товару.
- Фасування ідентифікується `id` рядка масиву (важливо для журналу складу й seed).

## Slug

- `slugField(source, validate?)` (`src/fields/index.ts`): `unique`, `index`; хук `beforeValidate` —
  введене значення проганяється через `slugify`, порожнє генерується з поля-джерела.
  `validate` — додаткова перевірка вже нормалізованого slug: так `animals` забороняє
  зарезервовані slug сторінок верхнього рівня (`catalog-pages.md`).
- `slugify` (`src/lib/slugify.ts`) — транслітерація за постановою КМУ № 55 (2010):
  є/ї/й/ю/я на початку слова — `ye`/`yi`/`y`/`yu`/`ya`, «зг» → `zgh`, апостроф і `ь` випадають,
  усе, що не `a-z0-9`, — дефіс.

## Артикули (SKU)

- Артикул унікальний **глобально**: серед `products.sku` і всіх `variants[].sku` разом
  (за ним товари зіставлятимуться з касою Checkbox). ← `src/lib/skus.ts`
- `normalizeSku` прибирає лише пробіли по краях; регістр зберігається (так само порівнює
  БД і unique-індекс).
- Хук `validateSkus` (`beforeValidate`, `src/collections/Products/hooks/validateSkus.ts`)
  нормалізує артикули, при частковому оновленні бере відсутні поля з `originalDoc`, шукає
  збіги в інших товарах (з `overrideAccess`, включно з чернетками) і всередині товару
  (`findSkuConflicts`) і кидає `ValidationError` з шляхом поля (`sku`, `variants.N.sku`).
- Обмеження: «знайти, потім записати» не захищає від двох одночасних збережень з однаковим
  новим артикулом варіанта в різних транзакціях. sku↔sku гарантує unique-індекс `products.sku`.

## Дублювання товару (кнопка «Duplicate» в адмінці)

- Унікальні `sku` і `slug` Payload сам доповнює « - Copy»; `variants[].sku` доповнює
  `beforeDuplicate`-хук поля — інакше копію відхилив би `validateSkus`.
- `stockQuantity` (товару й фасувань) у копії — 0 (`beforeDuplicate` у `stockQuantityField`):
  товар на складі не подвоюється.
