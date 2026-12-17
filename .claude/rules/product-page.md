---
paths:
  - "src/app/(frontend)/product/**"
  - "src/components/product/**"
  - "src/lib/productPage*.ts"
  - "src/lib/queries/product.ts"
  - "src/config/product.ts"
  - "src/lib/weight*.ts"
---

# Сторінка товару

Поля товару (`variants`, `packAmount`/`packUnit`, `minGrams`/`stepGrams`) — `catalog.md`.
Картка товару — `product-card.md`; шапка, кеш — `home-and-cache.md`. Крихти, `SITE_URL`, зарезервовані slug —
`catalog-pages.md`. Кошик, `CartButton` — `cart.md`; обране, `FavoriteButton` — `favorites.md`. Оформлення, ціни з
бази — `orders.md`. UI — `docs/design-system.md`.

## Маршрут ← `src/app/(frontend)/product/[slug]/page.tsx`

- `/product/{slug}`; `?pack={sku}` відкриває потрібне фасування. Сторінка й `generateMetadata`
  викликають `await connection()` (build не ходить у БД).
- Чернетка чи невідомий slug → `notFound()`; `generateMetadata` тоді повертає `{}`.
- Крихти — «Головна» + предки категорії з кешованого дерева (`getCategoryTree`, `ancestry`,
  `categoryHref`) + назва товару; той самий список дає JSON-LD `BreadcrumbList` (спільний
  `Breadcrumbs` з `src/components/catalog/`).
- Вкладки «Опис» (`RichText` з `@payloadcms/richtext-lexical/react`), «Склад», «Доставка і
  оплата» (`deliveryTab`): порожні опис/склад — без вкладки. Внизу вкладки доставки — посилання
  «Детальніше про доставку й оплату» → `/delivery`.
- Бічна плашка `helpAside` — лише якщо в `siteSettings` є телефон.
- «Схожі товари» — спільний `ProductCard`; порожньо — секції нема. Сітка як у каталозі:
  `grid-cols-2` → `md:grid-cols-3` → `xl:grid-cols-4` (картка однакової ширини скрізь); до
  `SIMILAR_LIMIT` = 4 товарів — один ряд на десктопі; на 3 колонках (md…xl) неповний другий ряд
  ховається (`hideOnThreeCols`, `home-and-cache.md`): 4 → 3.
- `<main>` має `pb-16` — відступ перед підвалом, як у каталозі.
- Назва (H1) і підписи фасувань (`PackPicker`) показуються через `bindUnits` (`home-and-cache.md`,
  «View-моделі»); SEO, JSON-LD і дані кошика — без змін.

## Дані ← `src/lib/queries/product.ts`

- `getProductBySlug(slug)` — опублікований товар (`PUBLISHED` + `slug`), лише потрібні поля;
  категорія й тварини — лише id (категорію Payload не підставляє зовсім — `maxDepth: 0`, `catalog.md`).
  Ключ `product:bySlug`, теги `products`, `brands`, `categories`, `animals` (`media` скидає `products`). Окремого тегу на товар
  модуль кешу не має: будь-яка зміна товарів скидає всі записи.
- `getSimilarProducts(productId, categoryId, animalIds)` — до `SIMILAR_LIMIT` = 4 опублікованих
  з тієї ж категорії, крім поточного, **для тих самих тварин** (хоча б однієї з
  `ProductPageView.animalIds`): котячий корм не радить корм для папуг. Сортування як «популярні»
  (`-sortWeight`, `-updatedAt`, `id`); менше `SIMILAR_MIN` = 3 — доповнення з батьківської
  категорії з усіма її нащадками (`descendantIds`) з тим самим фільтром тварин, без повторів
  (`pickSimilar`). Умова — `similarProductsWhere(categoryIds, excludeId, animalIds)`
  (`src/lib/queries/filters.ts`): `animals in animalIds`; товар без тварин — без цієї умови.
  Ключ `product:similar` (аргументи з БД, не з URL — набір ключів скінченний), теги `products`,
  `brands`, `animals`, `categories`.
- Наслідок: категорія верхнього рівня (батька нема) з малою кількістю товарів для цієї тварини
  дає менше 3 карток — аж до однієї.
- **Обмеження:** ключ `getProductBySlug` містить довільний slug з URL — кожен невідомий slug
  кешує `null` до години (`SAFETY_REVALIDATE_SECONDS`). Кеш росте від запитів до неіснуючих
  адрес (на відміну від ціни в каталозі, яку не кешують).

## View-модель ← `src/lib/productPage.ts`

- `toProductPage` → `ProductPageView`; компоненти не знають структури Payload.
- `productSale` → `Sale` трьох видів:
  - `packs` — є `variants`: кожне фасування з `sku`, ціною, старою ціною (лише якщо більша),
    `inStock` (залишок > 0) і `unitPrice` (`unitPriceKopiyky`, нема `packAmount` — `null`);
  - `weight` — `unit = kg`: ціна за 1 кг, `minGrams` — `effectiveMinGrams` (порожньо — 50, не менше 50; `catalog.md`),
    `stepGrams` (порожньо — `DEFAULT_STEP_GRAMS` = 10), `inStock` — `isInStock`;
  - `piece` — решта.
- `selectPack(packs, ?pack)` — фасування з `?pack`, інакше перше із залишком, інакше перше.
  Фасування без залишку можна вибрати — кнопка «Замовити».
- `galleryImages` — велике фото `full` (запасне `card`), мініатюра `thumbnail` (запасне `card`);
  фото без жодного розміру пропускається; `alt` порожній — назва товару.
- `hasRichText` — опис без тексту (порожній абзац редактора) вважається порожнім.
- Бренд веде на `/catalog?brand=<slug>`.
- `animalIds` — id тварин товару (для «Схожих»), без тварин — `[]`.

## SEO ← `productSeo`, `productJsonLd`, `generateMetadata`

- title — `seo.title` або «{Назва} — купити в Запоріжжі | My Pets Shop»; description —
  `seo.description` або шаблон з брендом і ціною (`priceText`: «від …» для фасувань, «… ₴/кг»).
- canonical — `/product/{slug}` без `?pack`; `openGraph` — `pageOpenGraph` (`seo.md`) з першим фото
  розміру `full` (`alt` — назва товару), без фото — загальна картинка сайту `/opengraph-image`.
- JSON-LD `Product` (name, sku, brand, description): фасування — `AggregateOffer`
  (lowPrice/highPrice, offerCount), інакше `Offer`; на вагу — ще `UnitPriceSpecification`
  за 1 `KGM`. `availability` — лише `InStock` / `PreOrder` (`AVAILABILITY`): `OutOfStock` навмисно
  нема — товар без залишку не знімається з продажу, а привозиться під замовлення (рішення власника),
  не «виправляти». Ціни — гривні рядком з 2 знаками.
  Без фото поле `image` не пишеться (порожній масив Rich Results вважає помилкою). Виводить спільний
  `JsonLd` (`<` екранується).

## Компоненти ← `src/components/product/`, тексти — `src/config/product.ts`

- `BuyBox` (клієнтський): бренд, H1, артикул обраного фасування/товару, наявність, фасування
  або вага, ціна (для фасування — ще «… ₴ за кг/л»), кількість, кнопка, «обране», блок
  доставки (`deliveryOptions`). Отримує з сервера лише потрібні поля й `initialPackSku`.
- Вибір фасування пише `?pack` через `window.history.replaceState` — без серверного рендеру,
  інші параметри URL зберігаються.
- `PackPicker` — нативні radio в `fieldset role="radiogroup"`. Кількість — `Stepper`, 1…`MAX_QUANTITY`
  (залишком не обмежується: наявність підтверджує менеджер).
- Мобільна липка панель (ціна + кнопка) з атрибутом `data-sticky-buy`; layout додає `body`
  нижній відступ, коли такий елемент є (`has-[[data-sticky-buy]]`).
- `WeightPicker`: швидкі кнопки + спільний `WeightInput`. Стартова вага — мінімум товару
  (`startWeight` = `minWeight`), тож на старті жодна швидка кнопка не виділена, якщо мінімум
  не збігається з нею. Під сумою — `weightNote`.
- `WeightInput` (сторінка товару й рядок кошика): поле грамів (застосовується на blur/Enter через
  `normalizeGrams`, підказка «Округлили до …» в `aria-live`), −/+ на `stepGrams`; `variant`
  `page` — «мін. … · крок … г» праворуч, `compact` (кошик) — «крок … г» під полем.
- `ProductGallery`: до 6 фото, тон фону — за id товару; ←/→ на головному фото гортають;
  мініатюри — кнопки з `aria-current`. Секція — `aria-label="Галерея товару"`. Фото — спільний
  `ProductImage` (`variant="page"`); без фото — заглушка з підписом «Фото скоро з'явиться», іконка —
  проп `placeholderIcon` = `placeholderIcon(tree, product.categoryId)` у `page.tsx` (`product-card.md`). Бейдж на
  фото — крім `weight`: «На вагу» вже є біля ціни (`BuyBox`).
- `ProductTabs` — WAI-ARIA Tabs (←/→, Home/End); усі панелі в HTML з сервера, неактивні `hidden`.
  Ряд вкладок — `overflow-x-auto` (на вузькому екрані прокручується); сіра лінія під ним — внутрішня
  тінь `inset 0 -1px 0 var(--color-line)`, не `border-b` + `-mb-px` у вкладок: від'ємний відступ давав
  1 px вертикального переповнення й скролбар під Windows. Перемикання з клавіатури докручує ряд до
  активної вкладки (`scrollIntoView` з `inline/block: "nearest"`) у `useLayoutEffect` — після рендеру,
  бо активна жирна й ширша.

## Вага й ціна за одиницю ← `src/lib/weight.ts`

- `MAX_GRAMS` = 10 000 — більше на одну позицію не продається.
- Межі: мінімум — `minGrams`, вирівняний вгору до кроку; максимум — `MAX_GRAMS`, вирівняний вниз.
- `normalizeGrams` — округлення до найближчого кратного `stepGrams`, потім обмеження межами;
  не число — мінімум. `parseGrams` — лише цифри (пробіли ігноруються), інакше `null`.
- `quickWeights` — з 300/500/1000/2000 г лише ті, що в межах і кратні кроку.
- `formatWeight`: «750 г», «1,25 кг», «2 кг».
- `weightTotalKopiyky` = `Math.round(ціна за кг × г / 1000)`.
- `unitPriceKopiyky(price, packAmount, packUnit)` — `round(price × 1000 / packAmount)` за `кг`
  (`g`) чи `л` (`ml`); нема обсягу — `null`. `formatUnitPrice` → «344,50 ₴ за кг».
