---
paths:
  - "src/collections/Orders.ts"
  - "src/lib/orderNumber*.ts"
  - "src/lib/orders/**"
  - "src/lib/queries/checkout.ts"
  - "src/app/(frontend)/checkout/actions.ts"
---

# Замовлення

Колекція `orders`, нумерація, створення замовлення з сайту (`createOrder`), ціни з бази, схема
запиту, захист від спаму. Сторінки `/checkout`, `/checkout/thanks` і сховище браузера —
`checkout.md`; сповіщення в Telegram і `logSafe` — `orders-notify.md`; телефон, ліміт запитів, IP —
`shared-lib.md`. Кошик у браузері й сторінка `/cart` — `cart.md`. Доступи — `cms-access.md`.

## Схема ← `src/collections/Orders.ts`

- `orderNumber` (unique, readOnly), `status`: `new` (за замовчуванням) | `confirmed` | `ready` |
  `shipped` | `done` | `cancelled`.
- `source`: `site` | `admin` (required, за замовчуванням `admin`; readOnly, у sidebar). З сайту — `site`.
- `checkoutKey` (unique, index, `admin.hidden`) — ключ спроби оформлення для ідемпотентності.
- `customerName`, `phone` (required); `comment` (покупця), `managerNote`.
- `items[]` (мінімум 1) — **знімок** на момент замовлення: `product` (relationship, при
  видаленні товару — `SET NULL`), `title`, `sku`, `unit` (`piece` | `kg`), `quantity`
  (штуки або грами, ≥ 1), `priceKopiyky` (за штуку або за 1 кг), `totalKopiyky`,
  `packLabel` (назва фасування, напр. «2 кг»), `preorder` (checkbox: залишку не вистачало).
- `totalKopiyky` замовлення. Усі суми — `kopiykyField` (цілі копійки).
- `deliveryMethod`: `nova_poshta` → `npCity`/`npCityRef`, `npWarehouse`/`npWarehouseRef`,
  `npWarehouseKind` (`branch` | `postomat`), `npVerified` (checkbox у sidebar); Ref-и, вид і
  `npVerified` — readOnly. `pickup` → `store` (relationship на `stores`). Поля показуються за умовою.
- `npVerified`: відмічено — пункт з підказок звірено з API НП; ні — НП не відповіла при
  оформленні (менеджер перевіряє перед відправкою); не задано — ручне введення.
- `notification` (група «Сповіщення» в sidebar): `telegramSentAt` (date), `telegramError` (text);
  обидва readOnly, field access `create`/`update` → `false` — пише лише сервер
  (`saveOrderNotification`, `overrideAccess: true`). Обидва порожні — сповіщення вимкнені або
  замовлення з адмінки. Див. `orders-notify.md`.
- Міграції: `source`, `checkoutKey`, `packLabel`, `preorder` — `20261202_152641_orders_checkout_fields`;
  `npWarehouseKind`, `npVerified` — `20261202_171442_orders_nova_poshta_fields`; `notification` —
  `20261203_105213_orders_telegram_notification` (`db-and-seed.md`).

## Номер замовлення

- Формат `РРРР-NNNNNN` («2026-000001»): рік + порядковий номер у межах року, 6 цифр
  (`SEQUENCE_DIGITS`). Нулі попереду роблять рядкове сортування рівним числовому.
  ← `src/lib/orderNumber.ts`
- Номер видає лише сервер — хук `assignOrderNumber` (`beforeChange`): при `create` значення
  з запиту ігнорується, береться найбільший `orderNumber` (`sort: "-orderNumber"`) і
  `nextOrderNumber(yearInKyiv(), last)`; при `update` лишається `originalDoc.orderNumber`.
- Новий рік → нумерація з `000001` (останній номер з іншого року не враховується).
- Рік — за `Europe/Kyiv` (`yearInKyiv`): сервер може жити в UTC.
- Гонка: два одночасні замовлення можуть отримати однаковий номер — друге впаде на
  unique-індексі `orderNumber`, дубля не буде (оформлення з сайту повторює вставку, див. нижче).

## Оформлення з сайту ← `src/lib/orders/createOrder.ts`

- Server action `placeOrder` (`src/app/(frontend)/checkout/actions.ts`) — публічний POST; лише
  збирає вхід (IP — `clientIpFrom`, `Date.now()`) і залежності (`CreateOrderDeps`: запити з
  `src/lib/queries/checkout.ts`, ліміт, логи) і викликає `createOrder(input, ctx, deps)`. Уся
  логіка — у `createOrder` (залежності інжектуються, покрито тестами без БД).
- Порядок перевірок `createOrder`:
  1. пастка `extraNote` не порожня → `rejected`; токен форми (`checkFormToken`) → `rejected`
     або `expired`;
  2. `placeOrderSchema` (zod). Помилки лише в `form` → `invalid` з `fieldErrors`
     (`checkoutFieldErrors`), інше → `rejected`;
  3. замовлення з тим самим `checkoutKey` (`idempotencyKey`) уже є → `ok` з ним (без ліміту й дубля);
  4. ліміт за IP (`rateLimiter.hit`) → `rate_limited`;
  5. самовивіз: магазин (`findStoreAddress`) має існувати, інакше `invalid` на `storeId`;
     5б. Нова Пошта з Ref-ами (вибір з підказок): `findNpWarehouse` (`findWarehouse`, без кешу,
     `nova-poshta.md`). Пункт є й його `cityRef` = `npCityRef` → назви міста й пункту та вид — з
     відповіді НП (не з форми), `npVerified: true`; НП не знає пункту чи місто інше → `invalid` на
     `npWarehouse` (`npWarehouseInvalid`); НП кинула помилку → назви з форми, Ref-и й вид
     зберігаються, `npVerified: false`. Без Ref-ів (ручні поля) — лише назви, без `npVerified`;
  6. ціни з бази (`findOffers` → `priceOrder`): будь-яка зміна (`changes`) або сума ≠
     `seenTotalKopiyky` → `cart_changed` з переліком змін, **замовлення не створюється**;
  7. `insertOrder` (`overrideAccess: true`) з `status: "new"`, `source: "site"`, повертає
     `{ id, orderNumber }`. Помилка вставки: є замовлення з цим ключем (паралельний запит) → `ok` з
     ним; інакше (зайнятий номер) — повтор, до `INSERT_ATTEMPTS` = 3 спроб;
  8. одразу після успішної вставки — `deps.onCreated(CreatedOrder)` (чернетка + `id`, `orderNumber`,
     `storeAddress`): рівно раз, лише для нового замовлення — не для повтору з тим самим ключем,
     гонки (`raced`), `cart_changed` чи помилок. Виняток з `onCreated` → `logError`, результат
     лишається `ok`.
- Будь-який виняток → `error` / `server`. Результат `PlaceOrderResult`: `ok` (з `OrderSummary`:
  номер, `phoneMasked`, доставка, `npPoint` — «відділення №12» з `warehouseLabelFrom(npWarehouseKind,
  npWarehouse)`, адреса магазину — без складу й повного телефону) | `invalid` |
  `cart_changed` | `error` (`rejected` | `rate_limited` | `expired` | `server`).
- Логи: `logRejected` пише лише причину (`SpamReason`), без IP, імені й телефону; `logError` —
  `logSafeMessage(error)` (`orders-notify.md`, «Логи без персональних даних»).
- **Залишок при оформленні не списується** (це робить менеджер); `preorder` позиції =
  `stockQuantity < amount`, вирішує сервер.

## Ціни лише з сервера ← `src/lib/orders/offers.ts`, `src/lib/orders/pricing.ts`

- Браузер шле на позицію лише `sku`, `amount` (штуки або грами) і `seenPriceKopiyky` — ціну, яку
  бачив покупець, **лише для порівняння**. Назва, ціна, одиниця, фасування, правила ваги — з бази.
- `findOffers(skus)` — опубліковані товари (`PUBLISHED`, `AS_VISITOR`) з таким `sku` або
  `variants.sku`, без кешу → `offersFromProducts` → `Map<sku, SkuOffer>`.
- `offersFromProducts`: товар з `variants` продає **лише артикули фасувань** (з фасуваннями —
  завжди `piece`); без фасувань — сам товар (`piece` чи `kg`). Мінімум ваги — `effectiveMinGrams`
  (порожньо — 50, не менше 50; `catalog.md`), порожній `stepGrams` → `DEFAULT_STEP_GRAMS`. Фото — перше з `thumbnail` (запасне `card`).
- `priceOrder(lines, offers)`: нема артикула → зміна `unavailable`; ціна ≠ побаченої → `price`;
  кількість поза правилами (`allowedAmount`: 1…`MAX_QUANTITY` шт; вага — `normalizeGrams`) →
  `amount` з виправленим значенням і чинними `minGrams`/`stepGrams`. Сума позиції (`lineTotal`):
  поштучно — ціна × кількість, на вагу — `weightTotalKopiyky`.
- `offerInStock` — є хоча б 1 шт або `minGrams` для ваги; `quoteLines` віддає кошику лише
  «в наявності» (`inStock`), сам залишок — ні.
- `SkuOffer.categoryId` — id категорії товару (`findOffers` вибирає `category`, лише id) або `null`.
  `quoteLines(skus, offers, tree)` додає в рядок `ok` `placeholderIcon` (`placeholderIcon(tree,
  categoryId)`, `product-card.md`); `tree` — кешоване дерево категорій.

## Схема запиту ← `src/lib/orders/schema.ts`

- Одна zod-схема для форми в браузері й для server action: `checkoutFormSchema`
  (`discriminatedUnion` за `deliveryMethod`: `pickup` → `storeId` (цифри); `nova_poshta` →
  обов'язкові `npCity`, `npWarehouse` і необов'язкові `npCityRef`, `npWarehouseRef` (`NP_REF_PATTERN`,
  у нижній регістр) та `npWarehouseKind` — усі три задані або всі порожні, інакше
  `npWarehouseInvalid` на `npWarehouse`), `placeOrderSchema` = `form` + `lines` (1…`MAX_ORDER_LINES` = 50,
  без повторів `sku`) + `seenTotalKopiyky` + `idempotencyKey` (uuid) + `formToken` + `extraNote`.
- Межі: ім'я `NAME_MIN`…`NAME_MAX` (2…60), `COMMENT_MAX` = 500, `NP_CITY_MAX` = 100,
  `NP_WAREHOUSE_MAX` = 200. Телефон зберігається нормалізованим (`normalizePhone`).
  Тексти помилок — `checkoutMessages`; порядок полів для фокусу — `CHECKOUT_FIELDS`.

## Захист від спаму

- Пастка: поле `extraNote` (в DOM — `name="extra_note"`, сховане й поза Tab).
- Токен форми ← `src/lib/orders/formToken.ts`: сторінка `/checkout` видає `issueCheckoutFormToken()`
  — `<час рендера>.<HMAC-SHA256>`, секрет — `PAYLOAD_SECRET` (`formTokenSecret`, мета
  `checkout-form` у підписі). Відправка раніше `MIN_FILL_MS` = 2 с → `too_fast`; старіше
  `MAX_TOKEN_AGE_MS` = 24 год → `expired` (покупцю — «оновіть сторінку»).
- Ліміт запитів (`rateLimit`), IP клієнта (`clientIpFrom`, `TRUSTED_PROXY_HOPS`) і телефон (`phone.ts`) — `shared-lib.md`.
