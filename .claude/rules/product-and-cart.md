---
paths:
  - "src/app/(frontend)/product/**"
  - "src/components/product/**"
  - "src/components/CartButton.tsx"
  - "src/components/CartToast.tsx"
  - "src/components/FavoriteButton.tsx"
  - "src/lib/productPage*.ts"
  - "src/lib/queries/product.ts"
  - "src/config/product.ts"
  - "src/lib/weight*.ts"
  - "src/lib/cart/**"
  - "src/lib/favorites/**"
  - "src/lib/localStore*.ts"
  - "src/app/(frontend)/cart/**"
  - "src/components/cart/**"
  - "src/config/checkout.ts"
---

# Сторінка товару, кошик і обране в браузері

Поля товару (`variants`, `packAmount`/`packUnit`, `minGrams`/`stepGrams`) — `catalog.md`.
Картка товару, шапка, кеш — `home-and-cache.md`. Крихти, `SITE_URL`, зарезервовані slug —
`catalog-pages.md`. Оформлення, ціни з бази, сторінка подяки — `orders.md`. UI — `docs/design-system.md`.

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
  категорія й тварини — лише id. Ключ `product:bySlug`, теги `products`, `brands`, `categories`,
  `animals` — усі колекції з `populate` (`media` скидає `products`). Окремого тегу на товар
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
  - `weight` — `unit = kg`: ціна за 1 кг, `minGrams` (порожньо — `DEFAULT_MIN_GRAMS` = 100),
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
- canonical — `/product/{slug}` без `?pack`; Open Graph — перше фото розміру `full`.
- JSON-LD `Product` (name, sku, brand, description): фасування — `AggregateOffer`
  (lowPrice/highPrice, offerCount), інакше `Offer`; на вагу — ще `UnitPriceSpecification`
  за 1 `KGM`. `availability` — `InStock` / `PreOrder`. Ціни — гривні рядком з 2 знаками.
  Без фото поле `image` не пишеться (порожній масив Rich Results вважає помилкою). `<` екранується.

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
- `WeightPicker`: швидкі кнопки + спільний `WeightInput`. Стартова вага — 500 г, якщо дозволено,
  інакше мінімум. Під сумою — `weightNote`.
- `WeightInput` (сторінка товару й рядок кошика): поле грамів (застосовується на blur/Enter через
  `normalizeGrams`, підказка «Округлили до …» в `aria-live`), −/+ на `stepGrams`; `variant`
  `page` — «мін. … · крок … г» праворуч, `compact` (кошик) — «крок … г» під полем.
- `ProductGallery`: до 6 фото, тон фону — за id товару; ←/→ на головному фото гортають;
  мініатюри — кнопки з `aria-current`. Фото — спільний `ProductImage` (`inset="page"`).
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

## Кошик у браузері ← `src/lib/cart/cart.ts` (логіка), `src/lib/cart/store.ts` (стан)

- Позиція `CartItem`: `sku` (ключ: артикул фасування або товару), `productId`, `slug`, `title`,
  `packLabel`, `image`, `priceKopiyky`, `preorder`; далі `unit: "piece"` + `quantity` або
  `unit: "kg"` + `grams`, `minGrams`, `stepGrams`.
- **Ціни в кошику — лише для показу** (на момент додавання; для `kg` — за 1 кг). При оформленні
  сервер перераховує все за `sku` (`orders.md`).
- `addItem` — той самий `sku` зливається: кількість/вага сумуються в межах (`MAX_QUANTITY` = 99;
  вага — `normalizeGrams`), решта полів оновлюється, `preorder` лишається `true`, якщо був.
  `setQuantity` ≤ 0 — видаляє. `cartCount` — кількість позицій (не штук). `cartSubtotalKopiyky` —
  сума `lineTotalKopiyky` (на вагу — `weightTotalKopiyky`).
- «Замовити» (нема залишку) додає позицію з `preorder: true`.
- `parseCart`: пошкоджений JSON — порожній кошик; невалідні позиції відкидаються, кількість/вага
  нормалізуються, дублікати `sku` зливаються.
- Стор: `useCart()`, `addToCart(item)` (також сповіщає `onCartAdded`-слухачів — тост),
  `updateCart(fn)` (довільна чиста функція з `cart.ts`), `removeFromCart(sku)`,
  `setCartAmount(sku, amount)` (через `setQuantity`), `clearCart()` (інші вкладки теж очищаються
  через подію `storage`). `useIsClient()` — `false` на сервері й під час гідратації: сторінки
  кошика й оформлення до гідратації показують заглушку, а не «кошик порожній».
  Текст тосту (`CartToast`: назва + фасування чи вага) — через `bindUnits`; `title` у кошику
  зберігається без змін.

## Синхронізація з сервером ← `src/lib/cart/cart.ts`, `src/components/cart/useCartQuote.ts`

- Server action `quoteCart(skus)` (`src/app/(frontend)/cart/actions.ts`): браузер шле лише
  артикули (zod, до `MAX_ORDER_LINES`), відповідь — `CartQuoteLine[]` з `quoteLines`
  (`orders.md`): `ok` з ціною, назвою, фасуванням, фото, брендом, `inStock`, правилами ваги, або
  `unavailable`. Ліміт — 60 запитів / хв з IP (`createMemoryRateLimiter`, IP — `clientIpFrom`).
  Зіпсований запит чи ліміт → `null`: кошик показує збережені ціни (`cartTexts.quoteError`).
- `useCartQuote(cart, active)` (спільний для `/cart` і `/checkout`) питає сервер **лише про
  артикули, про які ще не питав**: зміна кількості чи видалення запиту не повторюють. Віддає
  `status` (`loading` | `ready` | `error`), `brands`, `priceChanged` (sku → ціна до оновлення),
  `unavailable`, `applyChanges`.
- `applyQuote(cart, quote)` — оновлює ціну, назву, фото, фасування, `preorder = !inStock`,
  правила ваги (вага переокруглюється). Артикула нема або змінилась одиниця (штуки ↔ вага) —
  позиція `unavailable`: її треба видалити й додати заново.
- `applyServerChanges(cart, changes)` — зміни з відповіді `cart_changed`: нова ціна; виправлена
  кількість, для ваги разом із чинними `minGrams`/`stepGrams` (інакше кошик переокруглив би вагу
  за старими правилами й сервер знову відповів би «кошик змінився»). `unavailable` не видаляє.
- `orderLines(cart)` — позиції для оформлення: лише `sku`, `amount` (шт / г), `seenPriceKopiyky`.

## Сторінка `/cart` ← `src/app/(frontend)/cart/page.tsx`, `src/components/cart/`

- Сервер не читає Payload; `noindex, follow`. Крихти «Головна → Кошик».
- `CartView`: до гідратації — «Завантажуємо кошик…»; порожній — `EmptyCart` (кнопка «До каталогу»).
  Рядки — `CartLine`: фото, бренд (з `useCartQuote`), назва-посилання (`/product/{slug}`, для
  фасування — `?pack={sku}`), ціна за одиницю, бейджі «Немає в продажу» / «Ціну оновлено: було …» /
  «Під замовлення», кількість (`Stepper`, 1…`MAX_QUANTITY`) або вага (`WeightInput` `compact`),
  сума, «Видалити» (іконка `trash`).
- Позиції `unavailable` не входять у суму й блокують «Оформити замовлення» (`cartTexts.unavailableNote`).
  Панель «Ваше замовлення»: «Товари (N)», доставка «на наступному кроці», «Разом»; є вага —
  `cartTexts.weightNote`; завжди — `cartTexts.paymentNote`.
- `ClearCartButton` — підтвердження на місці (без `confirm()`): фокус на «Ні», Esc скасовує;
  після очищення фокус — на заголовок порожнього стану. Тексти — `cartTexts` (`src/config/checkout.ts`).

## Обране ← `src/lib/favorites/favorites.ts`, `src/lib/favorites/store.ts`

- Масив id товарів (рядки), без дублікатів, не більше `MAX_FAVORITES` = 200 (найстаріше випадає).
- `useFavorite(productId)` → `[isFav, toggle]`; кнопка — `FavoriteButton` (`variant` `card` | `page`,
  `aria-pressed`). Сторінки `/favorites` поки нема.

## Формат localStorage

| Ключ | Значення |
| :-- | :-- |
| `mps-cart-v1` | `{"items": CartItem[]}` (`serializeCart`) |
| `mps-favorites-v1` | `string[]` — id товарів |
| `mps-checkout-v1` | `{name, phone, np}` — контакти й вибір Нової Пошти останнього оформлення (`orders.md`; там і sessionStorage `mps-last-order`) |

## `createLocalStore` ← `src/lib/localStore.ts`

- Спільна основа для `useSyncExternalStore`: `subscribe`, `getSnapshot`, `getServerSnapshot`, `update`.
- Знімок стабільний, поки сирий рядок у сховищі не змінився (кеш за рядком).
- Серверний знімок — порожнє значення: до гідратації шапка показує «Кошик», серце — порожнє,
  без помилки гідратації.
- Подія `storage` (свій ключ або `key === null`) — синхронізація між вкладками.
- localStorage недоступний або кидає (приватний режим, переповнення) — стан живе в пам'яті вкладки.
