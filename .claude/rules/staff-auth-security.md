---
paths:
  - "src/collections/Users.ts"
  - "src/lib/staffPassword*.ts"
  - "src/lib/staffAuthRateLimit*.ts"
  - "src/proxy.ts"
  - "src/lib/email/**"
  - "src/lib/startupChecks*.ts"
  - "src/instrumentation*.ts"
  - "src/plugins/**"
  - "src/lib/staffTotpReset*.ts"
  - "scripts/staff-reset-2fa*.mjs"
---

# Вхід персоналу й безпека застосунку

Ролі й доступи `users` — `cms-access.md`; смужка персоналу, брендовані сторінки входу й екрани 2FA —
`staff-access.md`; деплой, Caddy, CI — `deploy.md`. Інструкція для людини (пошта, блокування,
скидання 2FA адміну) — `docs/deploy.md`; огляд безпеки — `docs/security.md`; як персоналу
налаштувати вхід з кодом — `docs/staff-2fa.md`.

## Сесія й блокування ← `auth` у `src/collections/Users.ts`

- `maxLoginAttempts: 5`, `lockTime` 15 хв: після 5 невірних паролів акаунт блокується. Лічильник —
  на акаунт, не на IP (перебір багатьох email з одного IP стримує ліміт нижче). Розблокувати раніше
  може лише адмін (`access.unlock: isAdmin`); розблокування обнуляє й лічильник кодів 2FA (хук плагіна).
- `tokenExpiration` — 8 год (у секундах, `8 * HOUR_S`); адмінка сама продовжує сесію, поки людина
  працює, тож фактично — 8 год без активності.
- `cookies.secure` — лише в `NODE_ENV === "production"` (на `http://localhost` браузер не зберіг би
  secure-cookie); `sameSite: "Lax"`, не `Strict`: посилання на `/admin/...` з Telegram інакше
  відкривало б сторінку входу.
- Підтвердження email (`verify`) вимкнене: персонал заводить адмін.

## Пароль ← `src/lib/staffPassword.ts`

- `MIN_STAFF_PASSWORD_LENGTH` = 12 (Payload сам вимагає лише 3). `staffPasswordError` — текст
  помилки або `null` (пароль підходить чи його в запиті нема). Наявні паролі не перевіряються.
- Перевірка — хук `checkStaffPassword` (`beforeOperation` у `Users.ts`, після `canonicalAuthPath`)
  на `create`, `update`, `resetPassword`. Хуки іменовані й експортовані — тести викликають кожен
  окремо, не залежачи від порядку в масиві. Саме
  `beforeOperation`: при `resetPassword` `beforeValidate`/`beforeChange` отримують документ без
  нового пароля у відкритому вигляді. Помилка — `ValidationError` на поле `password` з `args.req?.t`,
  щоб загальний текст («Поле … некоректне») був українською.
- Те саме правило — для `SEED_*_PASSWORD` у seed (`db-and-seed.md`).

## Ліміт за IP ← `src/lib/staffAuthRateLimit.ts`, `src/proxy.ts`

- `STAFF_AUTH_LIMITS`: `POST /api/users/login` — 10 / 15 хв, `POST /api/users/forgot-password` —
  5 / 60 хв, коди 2FA `POST /api/verify-totp` і `/api/setup-totp` (`TOTP_VERIFY_PATH`,
  `TOTP_SETUP_PATH`) — по 10 / 15 хв (setup плагін сам не рахує); окремий `createMemoryRateLimiter`
  на кожен ендпоінт, кінцеві `/` шляху обрізаються, інші методи й шляхи — пропуск.
- `src/proxy.ts` (Next 16 proxy, колишній middleware): IP — `clientIpFrom` з `TRUSTED_PROXY_HOPS`
  (`shared-lib.md`). Перевищено — 429 з `Retry-After` у секундах і `Cache-Control: no-store`; текст —
  `tooManyAttemptsMessage` («Забагато спроб. Спробуйте за N хв.»). Тіло: для login/forgot —
  `{ errors: [{ message }] }` (адмінка показує тост з `errors[0].message`), для ендпоінтів 2FA
  (`isTotpPath`) — `{ ok: false, message }` (форми плагіна показують тост лише з `message`).
- `matcher`: `/admin`, `/admin/:path*` (лише заголовок `x-pathname`, без ліміту — `staff-access.md`)
  і чотири шляхи з `STAFF_AUTH_LIMITS`. Свідомо вузький: proxy буферизує тіло запиту (до 10 МБ), на
  `/api/*` він обрізав би завантаження фото (фото йдуть через `/api/media`, не `/admin/*`).
- **Регістр шляху.** Matcher proxy чутливий до регістру, а Payload шукає ендпоінти без нього —
  `/api/users/LOGIN` чи `/api/VERIFY-TOTP` обійшли б ліміт. `isNonCanonicalStaffAuthPath` (шлях не в
  нижньому регістрі, але в нижньому — є в `STAFF_AUTH_LIMITS`) → 404: для login/forgotPassword — хук
  `canonicalAuthPath` (`NotFound`), для 2FA — обгортка ендпоінтів `canonicalTotpEndpoints`
  (`{ ok: false, message: "Не знайдено." }`). Local API шляху не має — не зачіпається.
- Лічильники — у пам'яті процесу proxy (один контейнер, технічний борг у `README.md`).
- GraphQL вимкнений (`graphQL: { disable: true }` у `src/payload.config.ts`): `loginUser` /
  `forgotPasswordUser` на `/api/graphql` обходили б цей ліміт. Сайт — Local API, адмінка — REST.

## Двофакторний вхід (TOTP) ← `src/plugins/staffTotp.ts`, плагін `payload-totp`

- Обов'язковий для всього персоналу: `payloadTotp({ collection: "users", forceSetup: true, totp:
  { issuer: "My Pets Shop" } })`. Після пароля — екран налаштування `/admin/setup-totp` (QR + код),
  якщо секрету ще нема, інакше `/admin/verify-totp`. Seed 2FA не налаштовує: тестовий персонал
  проходить налаштування при першому вході.
- `staffTotpPlugins` = `[payloadTotp(…), staffTotpTexts, canonicalTotpEndpoints, staffTotpViews]` —
  **останніми** в `plugins` `src/payload.config.ts`: плагін обгортає доступ лише колекцій, доданих до
  нього, колекції пізніших плагінів лишилися б без перевірки коду.
  - `staffTotpTexts` — `STAFF_TOTP_UK` поверх `totpPlugin` в `uk` (плагін кладе свій переклад поверх
    наших, тому окремий плагін після нього). Опис налаштування плагін рендерить як HTML — лише статичний текст.
  - `canonicalTotpEndpoints` — 404 на шляхи 2FA не в нижньому регістрі (розділ «Ліміт за IP»).
  - `staffTotpViews` — екрани плагіна `payload-totp/rsc#TOTPSetup|TOTPVerify` підмінені на
    `StaffTotpViews` (кнопка «Вийти», `staff-access.md`).
- Доступ: плагін обгортає access усіх колекцій (`totpAccess`) — без коду в цій сесії (і аноніму)
  `false`. Публічне читання для сайту — `custom: PUBLIC_READ_WITHOUT_TOTP` (`cms-access.md`).
  У `users` без коду — лише власний документ на час налаштування.
- Секрет — поле плагіна `totpSecret` (колонка `users.totp_secret`): access create/read/update `false`,
  `hidden`, у JWT не потрапляє. **Не шифрований** — хто має дамп БД чи бекап, має й секрети
  (README, «Технічний борг»; `docs/security.md`).
- Невірні коди — колекція плагіна `totp-attempts` (id = id користувача текстом, `attempts`,
  `lockUntil`); межа й час — ті самі `maxLoginAttempts: 5` / `lockTime` 15 хв з `Users.auth`.
  Блок копіюється в `users.lock_until`, тож і пароль у цей час не приймається.
- Міграція — `20261215_210925_staff_totp` (`db-and-seed.md`).
- **Скидання** (людина загубила телефон) — обнуляє `totpSecret` і рядок `totp-attempts`, наступний
  вхід — знову налаштування; інші поля не змінюються:
  - `POST /api/users/:id/reset-2fa` (`resetTotpEndpoint`, `resetStaffTotp` у `src/lib/staffTotpReset.ts`):
    власні ендпоінти плагін не обгортає — перевірка `totpAccess(isAdmin)` (адмін, що ввів код) → інакше
    403; собі — 400 (`RESET_TOTP_MESSAGES.self`); нема користувача — 404. Запис — `overrideAccess: true`,
    лічильник — `payload.db.deleteMany`. Кнопка — `ResetTotpButton` (`staff-access.md`).
  - Адмін сам собі — CLI `scripts/staff-reset-2fa.mjs` (`npm run staff:reset-2fa -- <email>`, `DATABASE_URI`
    з `.env`; на сервері — `docker compose … exec app node scripts/staff-reset-2fa.mjs <email>`, `deploy.md`):
    прямий SQL через `pg` (у образі нема Payload CLI), email без регістру, параметризований запит,
    одна транзакція; email не знайдено — `ROLLBACK`, код виходу 1. Назви колонок — з міграції плагіна:
    змінилась схема плагіна — оновити скрипт.
- **Обмеження:**
  - Плагін бере сторінку з заголовка `x-pathname` (ставить `src/proxy.ts`) — без query-рядка, тож після
    коду `back` веде на сторінку без query (напр. «Нові замовлення» зі смужки, відкриті до коду, —
    список без фільтра). Додавати query в `x-pathname` не можна — ламає редирект плагіна.
  - Персонал без коду на сайті бачить смужку без лічильника замовлень (`orders` — 403).
  - Заголовок вкладки на екранах 2FA — «Payload — My Pets Shop» (плагін не задає свій).
  - Dev: після додавання чи зміни плагіна — повний перезапуск `npm run dev` (стратегії входу Payload
    збирає при старті).

## CSRF і CORS ← `src/payload.config.ts`

- `csrf: [SITE_URL]`, `cors: [SITE_URL]`: cookie-сесія персоналу приймається лише із запитів з
  домену сайту. Local API (сторінки, server actions) це не зачіпає. Наслідок: адмінка зберігає
  зміни лише на адресі з `SITE_URL` (на `http://127.0.0.1:3100` — ні, `README.md`).
- `serverURL` свідомо не задано: з ним Payload робить адреси фото абсолютними, а `next/image` і
  JSON-LD розраховані на відносні `/api/media/file/…`.

## Відновлення пароля й пошта ← `src/lib/email/`

- `auth.forgotPassword` у `Users.ts`: тема — `PASSWORD_RESET_SUBJECT` («Відновлення пароля — My Pets
  Shop»), HTML — `passwordResetEmailHtml({ token, name })`.
- `passwordResetUrl` — `{SITE_URL}/admin/reset/{token}` (токен через `encodeURIComponent`), **лише
  від `SITE_URL`, не від `Host` запиту**: підроблений Host підставив би в лист чужий домен, і токен
  пішов би зловмиснику (host header injection).
- Лист — таблиці й inline-стилі, значення екрануються (`escapeHtml`); привітання з `name`, без
  імені — «Вітаємо!». Кольори — дзеркало токенів `COLORS` (поштові клієнти не знають CSS-змінних);
  кнопка — `coralInk`, а не coral: білий текст на coral має контраст нижче 4.5:1.
- `smtpSettingsFrom(env)` (`smtp.ts`): порожній `SMTP_HOST` → `null`, адаптер `nodemailerAdapter` не
  підключається (інакше nodemailer створив би тестовий акаунт Ethereal); Payload тоді пише в лог
  лише отримувача й тему — посилання там нема. `SMTP_HOST` задано, а `MAIL_FROM` порожній чи не
  адреса (`parseMailFrom`: «Назва <адреса>» або просто адреса; без назви — «My Pets Shop») —
  помилка. `SMTP_SECURE` `1`/`true` → TLS; порт за замовчуванням 465 (secure) / 587; `auth` — лише
  якщо задано `SMTP_USER` (Mailpit у dev — без логіна, `db-and-seed.md`).

## Перевірки на старті ← `src/lib/startupChecks.ts`, `src/instrumentation.ts`, `src/instrumentation-node.ts`

- `startupChecks(env)` → `{ errors, warnings }`; у повідомленнях — лише назви змінних, без значень.
  Помилки: `PAYLOAD_SECRET` коротший за `MIN_PAYLOAD_SECRET_LENGTH` = 32; `SITE_URL` не починається
  з `https://`, якщо не `ALLOW_INSECURE_SITE_URL=1` (лише для локального прод-стеку, на сервері не
  ставити). Попередження: порожній `SMTP_HOST`.
- `register()` в `instrumentation.ts` — лише `NODE_ENV === "production"` і не під час `next build`
  (`NEXT_PHASE`); при `NEXT_RUNTIME === "nodejs"` динамічно імпортує `instrumentation-node.ts` і
  викликає `startProductionServer()`. Node-код (`process.exit`, Payload) — лише в
  `instrumentation-node.ts`: Next збирає `instrumentation.ts` ще й для Edge, а імпорт під перевіркою
  `NEXT_RUNTIME` вирізається з Edge-збірки. `startProductionServer`: перевірки (попередження —
  `console.warn("[startup] …")`), далі `getPayload` (міграції, `deploy.md`). Будь-яка помилка →
  `console.error("[startup]", …)` і
  `process.exit(1)`: standalone-сервер Next після «Failed to prepare server» інакше далі приймає
  запити з помилкою на кожному; так контейнер перезапускається по колу з причиною в логах.
