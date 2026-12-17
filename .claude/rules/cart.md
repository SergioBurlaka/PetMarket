---
paths:
  - "src/lib/cart/**"
  - "src/components/cart/**"
  - "src/app/(frontend)/cart/**"
  - "src/lib/localStore*.ts"
  - "src/components/CartButton.tsx"
  - "src/components/CartToast.tsx"
  - "src/components/ClearListButton.tsx"
  - "src/config/checkout.ts"
---

# Кошик і обране в браузері

Сторінка товару, `WeightInput`, вага й ціна за одиницю (`src/lib/weight.ts`) — `product-page.md`.
Оформлення, ціни з бази (`quoteLines`) — `orders.md`; сторінки `/checkout`, подяки й сховище
оформлення — `checkout.md`. Обране (список, сторінка `/favorites`, серце в шапці) — `favorites.md`.
Ліміт запитів і IP — `shared-lib.md`. Шапка й тост — `home-and-cache.md`.
UI — `docs/design-system.md`.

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
  (`orders.md`): `ok` з ціною, назвою, фасуванням, фото, іконкою заглушки (`placeholderIcon`),
  брендом, `inStock`, правилами ваги, або `unavailable`. `findOffers` і `getCategoryTree()` (кеш) —
  паралельно, тож запит до БД один. Ліміт — 60 запитів / хв з IP (`createMemoryRateLimiter`, IP — `clientIpFrom`).
  Зіпсований запит чи ліміт → `null`: кошик показує збережені ціни (`cartTexts.quoteError`).
- `useCartQuote(cart, active)` (спільний для `/cart` і `/checkout`) питає сервер **лише про
  артикули, про які ще не питав**: зміна кількості чи видалення запиту не повторюють. Віддає
  `status` (`loading` | `ready` | `error`), `brands`, `placeholderIcons` (sku → іконка заглушки;
  до відповіді сервера порожньо — рядок показує `paw`), `priceChanged` (sku → ціна до оновлення),
  `unavailable`, `applyChanges`.
- `applyQuote(cart, quote)` — оновлює ціну, назву, фото, фасування, `preorder = !inStock`,
  правила ваги (вага переокруглюється). Артикула нема або змінилась одиниця (штуки ↔ вага) —
  позиція `unavailable`: її треба видалити й додати заново.
- `applyServerChanges(cart, changes)` — зміни з відповіді `cart_changed`: нова ціна; виправлена
  кількість, для ваги разом із чинними `minGrams`/`stepGrams` (інакше кошик переокруглив би вагу
  за старими правилами й сервер знову відповів би «кошик змінився»). `unavailable` не видаляє.
- `orderLines(cart)` — позиції для оформлення: лише `sku`, `amount` (шт / г), `seenPriceKopiyky`.

## Сторінка `/cart` ← `src/app/(frontend)/cart/page.tsx`, `src/components/cart/`

- Сервер не читає Payload; `robots` — `pageRobots({ index: false, follow: true })`, свій `openGraph`
  (`seo.md`). Крихти «Головна → Кошик».
- `CartView`: до гідратації — «Завантажуємо кошик…»; порожній — `EmptyCart` (кнопка «До каталогу»).
  Рядки — `CartLine`: фото (`ProductImage` `variant="thumb"`; без фото — заглушка з
  `placeholderIcons`), бренд (з `useCartQuote`), назва-посилання (`/product/{slug}`, для
  фасування — `?pack={sku}`), ціна за одиницю, бейджі «Немає в продажу» / «Ціну оновлено: було …» /
  «Під замовлення», кількість (`Stepper`, 1…`MAX_QUANTITY`) або вага (`WeightInput` `compact`),
  сума, «Видалити» (іконка `trash`).
- Позиції `unavailable` не входять у суму й блокують «Оформити замовлення» (`cartTexts.unavailableNote`).
  Панель «Ваше замовлення»: «Товари (N)», доставка «на наступному кроці», «Разом»; є вага —
  `cartTexts.weightNote`; завжди — `cartTexts.paymentNote`.
- «Очистити кошик» — `ClearListButton` з `cartTexts.clear` (`src/config/checkout.ts`); після
  очищення фокус — на заголовок порожнього стану.

## `ClearListButton` ← `src/components/ClearListButton.tsx`

- Спільне «Очистити» для кошика й обраного: підтвердження на місці (без `confirm()`), фокус на
  кнопку скасування, Esc чи вона скасовують і повертають фокус на кнопку. Тексти — пропом `texts`
  (`ClearListTexts`: `trigger`, `question` чи `null`, `confirm`, `cancel`, `groupLabel`, `cleared`);
  оголошення — через `announce` (`aria-live` у батьківському компоненті, бо кнопка зникає зі списком).
- `variant`: `link` (текстова `coral-ink`, кошик; за замовчуванням) | `outline` (контурна з іконкою
  `trash`, обране). < 640px питання — окремим рядком, дві кнопки під ним — в один ряд.

## Формат localStorage

| Ключ | Значення |
| :-- | :-- |
| `mps-cart-v1` | `{"items": CartItem[]}` (`serializeCart`) |
| `mps-favorites-v1` | `string[]` — id товарів |
| `mps-checkout-v1` | `{name, phone, np}` — контакти й вибір Нової Пошти останнього оформлення (`checkout.md`; там і sessionStorage `mps-last-order`) |

## `createLocalStore` ← `src/lib/localStore.ts`

- Спільна основа для `useSyncExternalStore`: `subscribe`, `getSnapshot`, `getServerSnapshot`, `update`.
- Знімок стабільний, поки сирий рядок у сховищі не змінився (кеш за рядком).
- Серверний знімок — порожнє значення: до гідратації шапка показує «Кошик», серце — порожнє,
  без помилки гідратації.
- Подія `storage` (свій ключ або `key === null`) — синхронізація між вкладками.
- localStorage недоступний або кидає (приватний режим, переповнення) — стан живе в пам'яті вкладки.
