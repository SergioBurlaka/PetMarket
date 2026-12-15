---
paths:
  - "src/collections/Users.ts"
  - "src/lib/staffPassword*.ts"
  - "src/lib/staffAuthRateLimit*.ts"
  - "src/proxy.ts"
  - "src/lib/email/**"
  - "src/lib/startupChecks*.ts"
  - "src/instrumentation.ts"
---

# Вхід персоналу й безпека застосунку

Ролі й доступи `users` — `cms-access.md`; смужка персоналу й брендовані сторінки входу —
`staff-access.md`; деплой, Caddy, CI — `deploy.md`. Інструкція для людини (пошта, блокування) —
`docs/deploy.md`, розділи «Пошта» і «Вхід персоналу».

## Сесія й блокування ← `auth` у `src/collections/Users.ts`

- `maxLoginAttempts: 5`, `lockTime` 15 хв: після 5 невірних паролів акаунт блокується. Лічильник —
  на акаунт, не на IP (перебір багатьох email з одного IP стримує ліміт нижче). Розблокувати раніше
  може інший адмін в адмінці.
- `tokenExpiration` — 8 год (у секундах, `8 * HOUR_S`); адмінка сама продовжує сесію, поки людина
  працює, тож фактично — 8 год без активності.
- `cookies.secure` — лише в `NODE_ENV === "production"` (на `http://localhost` браузер не зберіг би
  secure-cookie); `sameSite: "Lax"`, не `Strict`: посилання на `/admin/...` з Telegram інакше
  відкривало б сторінку входу.
- Підтвердження email (`verify`) вимкнене: персонал заводить адмін.

## Пароль ← `src/lib/staffPassword.ts`

- `MIN_STAFF_PASSWORD_LENGTH` = 12 (Payload сам вимагає лише 3). `staffPasswordError` — текст
  помилки або `null` (пароль підходить чи його в запиті нема). Наявні паролі не перевіряються.
- Перевірка — хук `beforeOperation` у `Users.ts` на `create`, `update`, `resetPassword`. Саме
  `beforeOperation`: при `resetPassword` `beforeValidate`/`beforeChange` отримують документ без
  нового пароля у відкритому вигляді. Помилка — `ValidationError` на поле `password` з `args.req?.t`,
  щоб загальний текст («Поле … некоректне») був українською.
- Те саме правило — для `SEED_*_PASSWORD` у seed (`db-and-seed.md`).

## Ліміт за IP ← `src/lib/staffAuthRateLimit.ts`, `src/proxy.ts`

- `STAFF_AUTH_LIMITS`: `POST /api/users/login` — 10 / 15 хв, `POST /api/users/forgot-password` —
  5 / 60 хв; окремий `createMemoryRateLimiter` на кожен ендпоінт, кінцеві `/` шляху обрізаються,
  інші методи й шляхи — пропуск.
- `src/proxy.ts` (Next 16 proxy, колишній middleware): IP — `clientIpFrom` з `TRUSTED_PROXY_HOPS`
  (`shared-lib.md`). Перевищено — 429 `{ errors: [{ message }] }` (формат Payload: адмінка показує
  тост) з `Retry-After` у секундах і `Cache-Control: no-store`; текст — `tooManyAttemptsMessage`
  («Забагато спроб. Спробуйте за N хв.»).
- `matcher` свідомо лише ці два шляхи: proxy буферизує тіло запиту (до 10 МБ), на `/api/*` він
  обрізав би завантаження фото.
- Лічильники — у пам'яті процесу proxy (один контейнер, технічний борг у `README.md`).
- GraphQL вимкнений (`graphQL: { disable: true }` у `src/payload.config.ts`): `loginUser` /
  `forgotPasswordUser` на `/api/graphql` обходили б цей ліміт. Сайт — Local API, адмінка — REST.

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

## Перевірки на старті ← `src/lib/startupChecks.ts`, `src/instrumentation.ts`

- `startupChecks(env)` → `{ errors, warnings }`; у повідомленнях — лише назви змінних, без значень.
  Помилки: `PAYLOAD_SECRET` коротший за `MIN_PAYLOAD_SECRET_LENGTH` = 32; `SITE_URL` не починається
  з `https://`, якщо не `ALLOW_INSECURE_SITE_URL=1` (лише для локального прод-стеку, на сервері не
  ставити). Попередження: порожній `SMTP_HOST`.
- `register()` в `instrumentation.ts` — лише `NEXT_RUNTIME === "nodejs"`, `NODE_ENV === "production"`
  і не під час `next build` (`NEXT_PHASE`): перевірки (попередження — `console.warn("[startup] …")`),
  далі `getPayload` (міграції, `deploy.md`). Будь-яка помилка → `console.error("[startup]", …)` і
  `process.exit(1)`: standalone-сервер Next після «Failed to prepare server» інакше далі приймає
  запити з помилкою на кожному; так контейнер перезапускається по колу з причиною в логах.
