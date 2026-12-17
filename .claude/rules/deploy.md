---
paths:
  - "Dockerfile"
  - ".dockerignore"
  - ".gitattributes"
  - "docker-compose*.yml"
  - "Caddyfile"
  - "deploy/**"
  - ".github/workflows/**"
  - ".github/dependabot.yml"
  - "scripts/shellcheck.mjs"
  - "scripts/actionlint.mjs"
  - "scripts/audit-*"
  - "scripts/staff-reset-2fa*.mjs"
  - "src/instrumentation*.ts"
  - "src/app/healthz/**"
  - "src/collections/Media.ts"
  - "next.config.ts"
  - ".env.production.example"
---

# Деплой: Docker на VPS, CI, бекапи

Інструкція для людини (сервер з нуля, оновлення, відкат, відновлення, чек-лист запуску) —
`docs/deploy.md`; перевірка образу локально — `README.md`. Тут — інваріанти для коду.

## Міграції й БД ← `src/payload.config.ts`, `src/instrumentation.ts`, `src/instrumentation-node.ts`

- `push: process.env.NODE_ENV !== "production"`: у dev схема синхронізується напряму, у продакшені
  push вимкнено. `prodMigrations: migrations` (з `src/migrations/index.ts`) — невиконані міграції
  Payload застосовує сам при ініціалізації. `npm run migrate` на сервері не потрібен.
- `register()` в `src/instrumentation.ts` у продакшені (не під час `next build` — `NEXT_PHASE`) при
  `NEXT_RUNTIME === "nodejs"` викликає `startProductionServer()` з `src/instrumentation-node.ts`
  (окремий файл — Node-код не потрапляє в Edge-збірку). Той спершу перевіряє налаштування (`startupChecks`: `PAYLOAD_SECRET` ≥ 32,
  `SITE_URL` на `https://` — `staff-auth-security.md`), потім викликає `getPayload`: міграції йдуть до
  першого запиту. Помилка перевірок чи міграції → `process.exit(1)` явно (standalone Next інакше
  працює далі після «Failed to prepare server») — контейнер перезапускається по колу, причина в логах.
- Локальний прод-стек на `http://localhost` — лише з `ALLOW_INSECURE_SITE_URL=1` у файлі змінних; на
  сервері не ставити (`docs/deploy.md`).
- **Бойову БД ніколи не запускати в dev** (і не переносити dev-базу на сервер): push лишає в таблиці
  міграцій позначку dev-push, після неї міграції на старті чекають підтвердження в терміналі —
  у контейнері застосунок не стартує. Те саме для тестової БД локального стеку: seed — лише з
  `NODE_ENV=production` (`README.md`).
- Відкат образу (`deploy/rollback.sh`) міграцій не скасовує: міграції мають лише додавати поля,
  щоб попередня версія працювала з новою схемою.

## Образ ← `Dockerfile`, `next.config.ts`, `.dockerignore`

- `output: "standalone"` у `next.config.ts`. Стадії `deps` → `builder` → `runner` на
  `node:22-bookworm-slim` (`NODE_IMAGE`; мажорна версія — та сама, що в `ci.yml`).
- Build у БД не ходить; `PAYLOAD_SECRET`/`DATABASE_URI` — заглушки лише в команді `npm run build`,
  у фінальний образ не потрапляють. Шрифт Onest (`next/font/google`) качається на build — потрібна мережа.
- Трасування кладе в `.next/standalone` увесь проєкт — після build з нього видаляються `src/*`
  (крім `src/assets`), `scripts`, `*.md` і конфіги. **`src/assets` лишається**: шрифти картинки для
  соцмереж (`src/app/opengraph-image.tsx`) читаються в рантаймі.
- `runner`: `NODE_ENV=production`, `PORT=3000`, `HOSTNAME=0.0.0.0`, `MEDIA_DIR=/app/media`; копіює
  `public`, standalone, `.next/static` і `scripts/staff-reset-2fa.mjs` (скидання 2FA адміну —
  `docker compose … exec app node scripts/staff-reset-2fa.mjs <email>`, `staff-auth-security.md`; Payload
  CLI в образі нема, скрипт працює через `pg`, який в образі є); працює від користувача `node`
  (`/app/media` — його).
  `HEALTHCHECK` — `fetch` `/healthz` самим Node (curl в образі нема), `start-period=60s` — на міграції.
- `.dockerignore` виключає `.env*` (крім шаблонів) — інакше standalone скопіював би `.env` в образ;
  а також `media`, `docs`, `qa`, `.git`, `.claude`, `deploy`, compose-файли, `Caddyfile`.

## Фото ← `src/collections/Media.ts`

- `upload.staticDir` = `path.resolve(process.cwd(), process.env.MEDIA_DIR || "media")`: локально —
  `media/` у корені, у контейнері — `/app/media`, куди змонтовано volume `media` (фото переживають
  оновлення образу).

## Перевірка стану ← `src/app/healthz/route.ts`

- `GET /healthz` — `await connection()`, `payload.count({ collection: "stores" })`: `{ ok: true }` або
  503 `{ ok: false }` (помилка — у `console.error` без даних); `Cache-Control: no-store`.
  Використовують `HEALTHCHECK` образу і `wait_healthy` у `deploy/lib.sh`.
- `healthz` — у `RESERVED_TOP_LEVEL_SLUGS` (`catalog-pages.md`).

## Compose ← `docker-compose.prod.yml`, `docker-compose.local.yml`

- Проєкт `name: petmarket-prod` (dev-компоуз — `petmarket`, не змішуються). Від назви залежать імена
  volumes (`petmarket-prod_backups`, `petmarket-prod_media`) — `PROJECT` у `deploy/restore.sh`.
- Сервіси: `app` (образ `${APP_IMAGE}:${APP_TAG:-latest}`, `env_file: ${ENV_FILE:-.env.production}` —
  увесь файл потрапляє в контейнер; `TRUSTED_PROXY_HOPS: "1"` — перед застосунком лише Caddy;
  `MEDIA_DIR: /app/media`), `postgres:17` (healthcheck `pg_isready`), `caddy:2`, `db-backup`, `media-backup`.
  Volumes: `pg_data`, `media`, `backups`, `caddy_data`, `caddy_config`. Логи — `json-file` 3 × 10 МБ.
- **Порти має лише Caddy (80, 443, 443/udp).** У `app` і `postgres` `ports` нема — Docker відкриває
  опубліковані порти в обхід `ufw`.
- `docker-compose.local.yml` — override лише для перевірки на своєму комп'ютері: `app` на
  `127.0.0.1:3100`, `postgres` на `127.0.0.1:5435`. На сервері не використовувати.
- Пошта (`SMTP_*`, `MAIL_FROM`) — з `.env.production`; порожній `SMTP_HOST` — листи відновлення пароля
  не надсилаються, на старті попередження (`staff-auth-security.md`; SPF/DKIM — `docs/deploy.md`).
- Секретів у compose нема; змінні — з `.env.production` (шаблон `.env.production.example`, LF).
  `POSTGRES_*` і `SITE_DOMAIN` обов'язкові (`:?`). Секрети — лише літери й цифри (`$` compose
  читає як змінну, `@ / :` ламають `DATABASE_URI`).

## Caddy ← `Caddyfile`

- `{$SITE_DOMAIN}` з автоматичним сертифікатом (для `localhost` — самопідписаний), `www.` → 301 на домен
  без www; `encode zstd gzip`; `reverse_proxy app:3000`; `request_body max_size 20MB` (фото в адмінці).
- Заголовки: `Strict-Transport-Security "max-age=31536000"`, `X-Content-Type-Options nosniff`,
  `Referrer-Policy strict-origin-when-cross-origin`, `X-Frame-Options SAMEORIGIN` (не `DENY`: адмінка
  вбудовує сторінки сайту для перегляду), `Permissions-Policy "camera=(), microphone=(), geolocation=(),
  payment=()"`, без `Server` і `X-Powered-By`.
- `/_next/static/*` — `>Cache-Control "public, max-age=31536000, immutable"`: `>` замінює заголовок
  Next, а не додає другий.

## Скрипти ← `deploy/`

- Спільне — `deploy/lib.sh`: корінь — тека над `deploy/`, `compose` = `docker compose -f
  docker-compose.prod.yml --env-file .env.production` (`ENV_FILE` можна перевизначити); `env_value`
  читає змінну з файлу без виконання (останній рядок, без `\r` і лапок по краях); `wait_healthy` —
  `/healthz` зсередини контейнера, до `HEALTH_TIMEOUT` = 60 с; `running_version` — тег і digest.
- `deploy.sh [тег]` — тег з аргументу, інакше `APP_TAG` з файлу, інакше `latest`; `pull app` →
  `up -d` (старий контейнер зупиняється до старту нового — двох одночасних міграцій нема) → `/healthz`.
- `rollback.sh sha-…` — той самий `deploy.sh` з тегом; щоб відкат пережив наступний деплой — `APP_TAG`
  у `.env.production`.
- `restore.sh <файл> | --list` — `*.sql.gz` (БД) або `*.tar.gz` (фото), з диска чи з volume бекапів;
  перевіряє `gzip -t`, питає `yes`, зупиняє `app` (trap піднімає його при будь-якому виході). БД —
  `DROP SCHEMA public CASCADE` + дамп **однією транзакцією** (`psql -1 -v ON_ERROR_STOP=1`): помилка —
  БД лишається як була. Фото — очищення volume і розпакування через `alpine:3`.
- Скрипти — bash з `set -euo pipefail`, `media-backup.sh` — POSIX sh (образ rclone — Alpine).
  Перевірка — `npm run lint:sh` (shellcheck у Docker, `scripts/shellcheck.mjs`, теки `deploy`, `deploy/backup`).

## Бекапи

- `db-backup` (`prodrigestivill/postgres-backup-local:17`): `@daily` (00:00 UTC), ротація 7 днів /
  4 тижні / 3 місяці у `backups:/backups/daily|weekly|monthly`.
- `media-backup` (`rclone/rclone:1`, cron 00:30 UTC → `deploy/backup/media-backup.sh`): `tar.gz` фото
  у `/backups/media/daily` (через `.tmp`), тижнева — у неділю, місячна — 1-го (жорсткі посилання),
  та сама ротація. Volume `media` змонтовано read-only з `nocopy` — інакше Docker скопіював би в
  порожній volume `/media` з Alpine з власником root і Payload не зміг би писати.
- `OFFSITE_REMOTE` задано — `rclone copy` усієї `/backups` у S3-сумісне сховище (конфіг `offsite` зі
  змінних `RCLONE_CONFIG_OFFSITE_*` ← `OFFSITE_S3_*`), видалення старших за `OFFSITE_KEEP_DAYS` (100).
  Порожній — бекапи лише на сервері (попередження в лозі).

## CI і образ ← `.github/workflows/`

- `ci.yml` (`name: CI`, job `checks`) — на кожен PR і push у `main`: Node 22, `npm ci`, `npm run audit:prod`,
  `tsc --noEmit`, `lint`, `lint:design` (шкала шрифтів і радіусів, `design-system.md`), `test`, `build`; БД не потрібна (заглушки `PAYLOAD_SECRET`/`DATABASE_URI`).
- `audit:prod` ← `scripts/audit-check.mjs`: `npm audit --omit=dev --json`, падає на `high`/`critical`.
  Виняток — лише конкретна advisory (GHSA-id) у `scripts/audit-allowlist.json` з `reason` і датою
  `reviewBy`: після неї виняток не діє і CI знову червоний. Рівень аудиту глобально не знижується.
  Поточні винятки й `overrides` (`dompurify`) — `README.md`, «Технічний борг».
- `.github/dependabot.yml`: npm — щотижня, до 5 PR, групи `payload` (`payload`, `@payloadcms/*` — одна
  версія) і `next-react`, мажорні оновлення ігноруються для `eslint` (плагіни `eslint-config-next` ще не
  підтримують ESLint 10), `graphql` (Payload 3 вимагає `^16`), `typescript` (поки Next/Payload не
  підтримають 7) і `@types/node` (мажор = Node у `Dockerfile`); github-actions — щомісяця, усі одним
  PR (група `github-actions`); docker (базовий образ `Dockerfile`) — щомісяця, мажорні
  оновлення `node` ігноруються (мажор Node міняється разом із `ci.yml` і `engines`). Мерж — людина.
  `concurrency` `ci-${{ github.ref }}`, `cancel-in-progress` — лише для `pull_request`: на `main` прогін,
  що йде, не скасовується; із кількох, що чекають у черзі, GitHub лишає найновіший — проміжний коміт
  швидкої серії мержів може лишитись без образу.
- `docker.yml` — **лише після зеленого CI на push у `main`, з того самого коміту**: тригер `workflow_run`
  (`workflows: [CI]` — точна назва з `ci.yml`, `types: [completed]`, `branches: [main]`) і
  `workflow_dispatch`. Job іде, якщо `workflow_run.conclusion == 'success'` і `workflow_run.event == 'push'`
  (відсікає CI з PR, чия гілка теж зветься `main`, зокрема з форку), або вручну лише з
  `refs/heads/main`. `concurrency: docker-image` без скасування.
- Коміт збірки — `workflow_run.head_sha || github.sha`: з нього `checkout` (`ref`), тег `sha-<7 символів>`
  і label `org.opencontainers.image.revision` (явно: metadata-action за замовчуванням пише `github.sha`,
  тобто голову `main`, а не зібраний коміт). `latest` — лише якщо цей коміт досі голова `main`
  (`git fetch --depth=1 origin main`, порівняння з `FETCH_HEAD`; `{{is_default_branch}}` у `workflow_run`
  ненадійний): повторний CI старого коміту дає його `sha-…`, але не повертає `latest` на старий код.
- Образ — `ghcr.io/<owner/repo в нижньому регістрі>`, label `org.opencontainers.image.source` прив'язує
  пакет до репозиторію; кеш `type=gha`. Автодеплою нема — на сервер ставить людина `deploy/deploy.sh`.
- Захист `main` (Ruleset, обов'язкова перевірка `checks`) налаштовується в GitHub — описано в `docs/deploy.md`.
- Перевірка workflow — `npm run lint:gha` (actionlint у Docker, `scripts/actionlint.mjs`).

## Кінці рядків ← `.gitattributes`

- `*.sh`, `Caddyfile`, `Dockerfile`, `docker-compose*.yml`, `.env.production.example` — завжди LF
  (на Windows теж), інакше `sh` у контейнері падає на `\r`.
