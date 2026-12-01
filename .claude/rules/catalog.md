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
---

# Каталог (товари, категорії, тварини, бренди, магазини, налаштування сайту)

Доступи до колекцій — `cms-access.md`. Залишки й журнал складу — `inventory.md`.

## Колекції

- `products` ← `src/collections/Products/index.ts`: `title`, `slug`, `status`
  (`draft` за замовчуванням | `published`), `sku` (required, unique), `barcode`, `brand`,
  `category` (required, одна), `animals` (hasMany), `images` (upload → `media`, hasMany),
  `description` (richText), `composition`, `unit`, ціни, `minGrams`/`stepGrams`,
  `stockQuantity`, `variants`, `badges` (`hit` | `new` | `promo`), `promoLabel`, `seo.title`/`seo.description`.
  Адмін-пошук — за `title`, `sku`, `barcode`.
- `categories` — дерево через `parent` (не може бути батьком сама собі — `filterOptions`);
  плагін `nestedDocsPlugin` додає `breadcrumbs` з повним шляхом («Наповнювачі › Силікагелеві»),
  URL — склеєні slug предків. ← `src/collections/Categories.ts`, `src/payload.config.ts`
  Для плиток головної: `showOnHome` (checkbox, за замовчуванням `false`) — до 8 плиток за
  `order`; `shortName` — підпис плитки, порожньо — `name` (див. `home-and-cache.md`).
- `animals` — окремий від категорії вимір: товар може підходити кільком тваринам.
  `icon` у `animals`/`categories` — ім'я іконки з `src/components/Icon.tsx`.
- `brands` (`name`, `slug`, `logo`), `stores` (офлайн-магазини для самовивозу: адреса,
  графік, телефон, `lat`/`lng`; залишків не зберігають — склад спільний).
- `media` — лише `image/*`, `alt` обов'язковий; розміри `thumbnail` 300, `card` 600, `full` 1200
  (webp). Файли лежать у `/media/` (у `.gitignore`), віддаються Payload з
  `/api/media/file/…` — цей шлях дозволено для `next/image` (`images.localPatterns` у `next.config.ts`).
- `siteSettings` (global): `phone`, `topBarText`, `instagramUrl`, `weeklyPromos[]`
  (`label`, `badge`, `accent`: `navy` | `coral`).
- Кожна з цих колекцій (і `siteSettings`) має хуки ревалідації кешу сайту
  (`revalidateCollection` / `revalidateGlobal`, `src/hooks/revalidate.ts`) — див. `home-and-cache.md`.

## Ціни й одиниці

- Гроші — цілі копійки. Поля цін створює `kopiykyField` (`src/fields/index.ts`): `number`,
  `min: 0`, валідація `Number.isInteger`. Конвертація — `uahToKopiyky` / `kopiykyToUah`
  (`src/lib/money.ts`, кидають `RangeError` на нецілі/нескінченні).
- `unit`: `piece` (поштучно) | `kg` (на вагу). Для `kg` `priceKopiyky` — ціна за 1 кг,
  `minGrams`/`stepGrams` (за замовчуванням 100) показуються лише для `kg`.
- `oldPriceKopiyky` — закреслена ціна під час акції.

## Фасування (`variants`)

- Рядок: `label` («400 г»), `sku` (required), `priceKopiyky`, `oldPriceKopiyky`, `stockQuantity`.
- Якщо варіанти є — ціна й залишок беруться з них, а не з полів товару.
- Фасування ідентифікується `id` рядка масиву (важливо для журналу складу й seed).

## Slug

- `slugField(source)` (`src/fields/index.ts`): `unique`, `index`; хук `beforeValidate` —
  введене значення проганяється через `slugify`, порожнє генерується з поля-джерела.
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
