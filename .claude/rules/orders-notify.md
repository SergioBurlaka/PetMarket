---
paths:
  - "src/lib/notify/**"
  - "src/lib/logSafe*.ts"
  - "scripts/telegram-chat-id.mjs"
  - "src/app/(frontend)/checkout/actions.ts"
---

# Сповіщення про замовлення

Сповіщення в Telegram-групу про нові замовлення з сайту. Колекція `orders` (поле `notification`),
`createOrder` і `onCreated` — `orders.md`. Логи без персональних даних (`logSafe`) — тут, нижче.
Телефон (`formatPhone`) — `shared-lib.md`.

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
  телефон (`formatPhone` — повний номер `+380 67 123 45 67`; не номер — як збережено, через
  `escapeHtml`), доставка (самовивіз — адреса магазину; НП — місто й пункт через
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

## Логи без персональних даних ← `src/lib/logSafe.ts`

- `logSafeMessage(error)`: `message` до `params:` (у параметрах помилки drizzle — ім'я й телефон),
  до 500 символів; не `Error` — «невідома помилка». Використовують `placeOrder`
  (`src/app/(frontend)/checkout/actions.ts`, `logError`) і `createOrderNotifier`.
