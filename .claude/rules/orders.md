---
paths:
  - "src/collections/Orders.ts"
  - "src/lib/orderNumber*.ts"
  - "src/lib/orders/**"
  - "src/lib/queries/checkout.ts"
  - "src/app/(frontend)/checkout/**"
  - "src/components/checkout/**"
  - "src/config/checkout.ts"
  - "src/lib/phone*.ts"
  - "src/lib/rateLimit*.ts"
  - "src/lib/clientIp*.ts"
  - "src/lib/notify/**"
  - "src/lib/logSafe*.ts"
  - "scripts/telegram-chat-id.mjs"
---

# Замовлення й оформлення

Колекція `orders`, нумерація, оформлення з сайту (`/checkout`, `/checkout/thanks`). Кошик у
браузері й сторінка `/cart` — `product-and-cart.md`. Доступи — `cms-access.md`.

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
  замовлення з адмінки. Див. «Сповіщення в Telegram».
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
  `logSafeMessage(error)` (`src/lib/logSafe.ts`): `message` до `params:` (у параметрах помилки
  drizzle — ім'я й телефон), до 500 символів; не `Error` — «невідома помилка».
- **Залишок при оформленні не списується** (це робить менеджер); `preorder` позиції =
  `stockQuantity < amount`, вирішує сервер.

## Сповіщення в Telegram ← `src/lib/notify/`

- `placeOrder` передає `onCreated: (order) => after(() => notifyNewOrder(order))` (`after` з
  `next/server`): відповідь покупцю не чекає Telegram, надсилання не губиться після відповіді.
  `notifyNewOrder` — `createOrderNotifier` (один на процес) з `TELEGRAM_BOT_TOKEN`,
  `TELEGRAM_CHAT_ID`, `SITE_URL`, `saveResult: saveOrderNotification`. Лише замовлення з сайту.
- `createOrderNotifier` (`notifyNewOrder.ts`) нічого не кидає. Нема токена чи chat id (після
  `trim`) → нічого не шле, `warn` один раз на процес. Інакше `formatOrderMessage` →
  `sendTelegramMessage` → `saveResult(id, NotificationResult)`: `{ telegramSentAt: ISO }` або
  `{ telegramError }` (текст `TelegramError`; інша помилка — «невідома помилка», бо могла містити URL
  з токеном). Збій `saveResult` лише логується. Логи — лише номер замовлення й текст помилки.
- `sendTelegramMessage` (`telegram.ts`): Bot API `sendMessage`, `parse_mode: "HTML"`, без
  прев'ю посилань. Тайм-аут `TELEGRAM_TIMEOUT_MS` = 10 с — **без повтору** (запит міг дійти, повтор
  дав би дубль). Мережева помилка чи 5xx — один повтор через `TELEGRAM_RETRY_DELAY_MS` = 2 с;
  429 — через `retry_after`, у межах 2…10 с (`TELEGRAM_MAX_RETRY_AFTER_MS`); інші 4xx — без повтору.
  `TelegramError` містить лише код і `description` (до 200 символів), без токена й URL.
- `formatOrderMessage(order, siteUrl)` (`formatOrderMessage.ts`, чиста функція): номер, ім'я й
  телефон (`formatPhoneInput`), доставка (самовивіз — адреса магазину; НП — місто й пункт через
  `warehouseLabelFrom`, ручне введення як є; `npVerified === false` → «Пункт не перевірено»),
  позиції, «Разом», коментар, посилання `<siteUrl>/admin/collections/orders/<id>`. Суми —
  `formatUah` + «₴», вага — `formatWeight`, передзамовлення позначене. Дані покупця —
  `escapeHtml` (`&`, `<`, `>`).
- `lineTitle`: фасування (`packLabel`) дописується до назви через кому, лише якщо назва його ще не
  містить (порівняння без регістру й пробілів: «2 кг» = «2кг»).
- Ліміт `TELEGRAM_TEXT_LIMIT` = 4096: позиції ховаються з кінця з рядком «…і ще N позицій»
  (`pluralUk`), «Разом» — завжди повна сума. Коментар обрізається до `COMMENT_PREVIEW_MAX` = 500.
- ID групи — `npm run telegram:chat-id` (`scripts/telegram-chat-id.mjs`, `node --env-file=.env`):
  `getUpdates`, друкує id і назви чатів, токен не друкує. Запускає людина.

## Ціни лише з сервера ← `src/lib/orders/offers.ts`, `src/lib/orders/pricing.ts`

- Браузер шле на позицію лише `sku`, `amount` (штуки або грами) і `seenPriceKopiyky` — ціну, яку
  бачив покупець, **лише для порівняння**. Назва, ціна, одиниця, фасування, правила ваги — з бази.
- `findOffers(skus)` — опубліковані товари (`PUBLISHED`, `AS_VISITOR`) з таким `sku` або
  `variants.sku`, без кешу → `offersFromProducts` → `Map<sku, SkuOffer>`.
- `offersFromProducts`: товар з `variants` продає **лише артикули фасувань** (з фасуваннями —
  завжди `piece`); без фасувань — сам товар (`piece` чи `kg`). Порожні `minGrams`/`stepGrams` →
  `DEFAULT_MIN_GRAMS` / `DEFAULT_STEP_GRAMS`. Фото — перше з `thumbnail` (запасне `card`).
- `priceOrder(lines, offers)`: нема артикула → зміна `unavailable`; ціна ≠ побаченої → `price`;
  кількість поза правилами (`allowedAmount`: 1…`MAX_QUANTITY` шт; вага — `normalizeGrams`) →
  `amount` з виправленим значенням і чинними `minGrams`/`stepGrams`. Сума позиції (`lineTotal`):
  поштучно — ціна × кількість, на вагу — `weightTotalKopiyky`.
- `offerInStock` — є хоча б 1 шт або `minGrams` для ваги; `quoteLines` віддає кошику лише
  «в наявності» (`inStock`), сам залишок — ні.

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
- Ліміт ← `src/lib/rateLimit.ts`: інтерфейс `RateLimiter` асинхронний (`hit(key, now)`), щоб
  реалізацію з Postgres чи Redis підставити без змін у викликах. Зараз —
  `createMemoryRateLimiter` (ковзне вікно в пам'яті процесу, чистка після `sweepAfterKeys`
  ключів): оформлення — 5 спроб / 10 хв з IP. На serverless ліміт у пам'яті майже не діє —
  технічний борг у `README.md`.
- IP ← `src/lib/clientIp.ts`: `clientIpFrom` бере елемент `X-Forwarded-For` на позиції
  `TRUSTED_PROXY_HOPS` з кінця (перший елемент підробляє клієнт); ланцюжок коротший —
  `X-Real-IP`, інакше `unknown`; `0` — заголовкам не довіряємо, ліміт спільний (`direct`).
  Не задано чи невалідне — `DEFAULT_TRUSTED_PROXY_HOPS` = 1. Значення має відповідати
  кількості проксі на деплої, інакше ліміт обходиться підміною заголовка.

## Телефон ← `src/lib/phone.ts`

- `normalizePhone` — «067 123 45 67», «+38 (067)…» → `+380671234567`, не номер — `null`
  (також основа `telHref`, `home-and-cache.md`).
- `formatPhoneInput` — маска поля `+380 XX XXX XX XX` (`PHONE_PREFIX`), приймає вставлене «0671234567».
- `maskPhone` — `+380 67 *** ** 45` для сторінки подяки.
- `formatPhone` — номер для показу `+380 96 179 33 26` з будь-якого запису (не номер — `null`);
  ним `getSite` будує `site.phone.label` (шапка, підвал, плашки, блок «Продавець»), `href` — `telHref` без пробілів.

## Сторінка `/checkout` ← `src/app/(frontend)/checkout/page.tsx`, `src/components/checkout/`

- Сервер: `await connection()`, магазини — `getStores()`, токен форми; `noindex, nofollow`.
- `CheckoutView` (клієнтський): до гідратації — заглушка; порожній кошик → `router.replace("/cart")`
  (крім щойно оформленого). Кроки: Контакти → Як отримати → Коментар; праворуч `OrderSummaryPanel`
  (позиції, «Змінити» → `/cart`, доставка з `deliveryOptions`, «Разом», кнопка).
- За замовчуванням `nova_poshta`; самовивіз показується, лише якщо є магазини.
- `NovaPoshtaFields` — місто й пункт з підказками НП, при збої НП — ручні поля (`nova-poshta.md`).
  Блок лишається змонтованим (`hidden`) і при самовивозі: його стан має збігатися з полями форми
  після перемикання туди й назад. Поля форми — `fields.tsx`
  (`TextField`, `TextAreaField`, `GroupError`; помилка — `aria-invalid` + `aria-describedby`).
- Валідація тією самою схемою: помилки показуються після першої спроби; фокус — на перше поле з
  помилкою. Позиції «Немає в продажу» (`useCartQuote`) блокують відправку — одна плашка з
  посиланням у кошик. Ціни, які сторінка оновила сама, показуються списком «Ціни оновлено…».
- Відправка: `idempotencyKey` = `crypto.randomUUID()` один на спробу (збій мережі → повтор з тим
  самим ключем); `lines` — `orderLines(cart)`, `seenTotalKopiyky` — сума кошика.
  `cart_changed` → `applyChanges` оновлює кошик, плашка «Кошик змінився» з переліком, покупець
  підтверджує ще раз. Успіх → контакти й вибір НП у `mps-checkout-v1`, підсумок у `mps-last-order`,
  `clearCart()`, `router.replace("/checkout/thanks")`.
- Під кнопкою й `confirmNote` — рядок згоди: «Підтверджуючи замовлення, ви погоджуєтеся з умовами
  публічної оферти (`/terms`) і політикою конфіденційності (`/privacy`)». Без чекбокса — оформлення
  означає прийняття оферти. Посилання — `target="_blank"` (щоб не загубити заповнену форму) зі
  `sr-only`-підказкою «(відкриється в новій вкладці)». Тексти — `consent*`, `newTabHint`.
- Тексти — `checkoutTexts`, `deliveryOptions` у `src/config/checkout.ts`.

## Сторінка подяки `/checkout/thanks` ← `src/components/checkout/ThanksView.tsx`

- Сервер замовлення не читає (лише телефон магазину з `getSite`). Номер, маскований телефон і
  доставка — лише з sessionStorage `mps-last-order` цієї вкладки (`readLastOrder`); нема чи
  зіпсоване — загальний текст без номера. Пункт НП — `npPoint` («у відділення №12, Запоріжжя»),
  ручне введення — `npWarehouse` як ввів покупець. Замовлення за номером сервер не віддає: номери
  послідовні, чужі дані можна було б перебрати.

## Сховище браузера ← `src/lib/orders/clientStorage.ts`

| Ключ | Де | Значення |
| :-- | :-- | :-- |
| `mps-checkout-v1` | localStorage | `{name, phone, np}` — підставляються в наступне оформлення (`parseContacts`). `np` — `{city, kind, warehouse}` останнього вибору з підказок (zod-схема; пункт іншого виду, ніж `kind`, — відкидається); ручні поля й самовивіз попередній `np` не стирають |
| `mps-last-order` | sessionStorage | `OrderSummary` (`saveLastOrder` / `parseLastOrder`: номер `\d{4}-\d{6}`) |
