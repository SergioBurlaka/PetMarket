# Завдання 11 — Деплой на VPS (Docker Compose + Caddy + бекапи + CI)

> Спец написано в чаті claude.ai; реалізація — `/feature docs/tasks/11-deploy.md`.
> Хостинг: **VPS з Ubuntu 24.04 LTS**, 2 vCPU / 4 GB RAM (OVHcloud VPS-1 у Варшаві або hosting.in.ua KVM-VPS-4G у Німеччині —
> остаточно вирішують власники; інструкції однакові для обох). Один сервер, один екземпляр застосунку.
> Цей код пишеться в репо; **дії на сервері, в DNS, на GitHub (секрети) — робить людина за інструкцією `docs/deploy.md`**.

## Мета

Сайт працює на домені з HTTPS, оновлюється однією командою, переживає перезапуск сервера, має щоденні бекапи бази й фото,
а відкат на попередню версію займає хвилину. На першому розгортанні сайт закритий від пошуковиків (`SITE_INDEXING` порожній).

## Що підготувати людині ДО запуску
- Купити VPS (Ubuntu 24.04), отримати IP і root-доступ; SSH-ключ на своєму комп'ютері.
- Домен (власники) і доступ до DNS; на першому етапі можна піддомен, напр. `staging.<домен>`.
- GitHub: увімкнений GitHub Container Registry для репо (пакет образу — публічний, бо репозиторій публічний).
- Значення для `.env.production` на сервері: новий `PAYLOAD_SECRET`, пароль БД, ключі НП і Telegram (власників), `SITE_URL`.
- Для бекапів поза сервером (рекомендовано): бакет S3-сумісного сховища (OVH Object Storage / Backblaze B2) і ключі доступу.

## Рішення

### 1. Образ застосунку
- `next.config.ts`: `output: "standalone"`.
- `Dockerfile` (multi-stage, `node:22-bookworm-slim` — версія Node з `engines`):
  `deps` (`npm ci`) → `builder` (`npm run build`; build **не ходить у БД** — так уже влаштовано сайт) →
  `runner`: лише `.next/standalone`, `.next/static`, `public`, користувач без root, `NODE_ENV=production`, `PORT=3000`,
  `HEALTHCHECK` на `/healthz`. Перевірити, що `sharp` є в standalone (фото й `next/image`).
- `.dockerignore`: `node_modules`, `.next`, `.env*` (крім прикладів), `media`, `qa`, `docs`, `.git`, `.claude`.
- Розмір образу — у звіт (орієнтир < 400 МБ).

### 2. Міграції й дані
- Міграції БД — **автоматично під час старту**: `postgresAdapter({ …, prodMigrations: migrations })` з `src/migrations/index.ts`
  (Payload застосовує невиконані міграції при ініціалізації в production). У dev як зараз (push).
  Перевірити на чистій БД: перший старт створює всю схему; повторний — нічого не робить.
- **Seed у продакшені не запускається** (демо-товари). Перший адмін — через екран Payload «Створити першого користувача» на `/admin`.
- Фото (`media`): `upload.staticDir` — явний шлях зі змінної `MEDIA_DIR` (за замовчуванням `media` у корені проєкту, як зараз),
  у контейнері — volume `/app/media`.

### 3. `/healthz`
- `src/app/healthz/route.ts`: `GET` → 200 `{ ok: true }`, якщо БД відповідає (простий запит через Payload), інакше 503.
  Без кешу, без даних, `robots` не стосується. Додати `healthz` у зарезервовані slug.

### 4. `docker-compose.prod.yml` (в репо, без секретів)
- `app` — образ `ghcr.io/<owner>/petmarket:${APP_TAG:-latest}`, `env_file: .env.production`, `depends_on: postgres (healthy)`,
  volume `media:/app/media`, без відкритих портів назовні, `restart: unless-stopped`.
- `postgres` — `postgres:17`, volume `pg_data`, healthcheck, **без** `ports` (недоступна з інтернету).
- `caddy` — `caddy:2`, порти 80/443, `Caddyfile` з репо, volumes `caddy_data`, `caddy_config`. Сертифікат Let's Encrypt — автоматично.
- `backup` — щоденний `pg_dump` (образ на кшталт `prodrigestivill/postgres-backup-local` або власний з cron): зберігати 7 щоденних,
  4 тижневі, 3 місячні копії в volume `backups`; той самий контейнер чи окремий — щоденний архів `media`.
  Відправка копій поза сервер (`rclone` у S3-сумісне сховище) — вмикається змінними; порожні — лише локально (і попередження в README).
- Логи: драйвер `json-file` з `max-size: 10m`, `max-file: 3` для всіх сервісів.
- `TRUSTED_PROXY_HOPS=1` (перед застосунком Caddy).

### 5. `Caddyfile`
- `{$SITE_DOMAIN}` → `reverse_proxy app:3000`; `www.` → редирект на домен без `www`; `encode zstd gzip`;
  заголовки безпеки: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-Frame-Options: SAMEORIGIN` (перевірити, що адмінка Payload працює). Кеш для `/_next/static/*` — довгий (immutable).

### 6. `.env.production.example`
- Усі змінні з `.env.example` + `SITE_DOMAIN`, `APP_TAG`, `MEDIA_DIR`, `POSTGRES_USER/PASSWORD/DB`, `DATABASE_URI` на `postgres:5432`,
  змінні бекапу. Коментар біля кожної, звідки взяти. `SITE_INDEXING=` — порожньо до рішення про запуск.

### 7. GitHub Actions
- `ci.yml` — на кожен PR і push у `main`: `npm ci`, `tsc --noEmit`, `lint`, `test`, `build` (з порожньою БД-змінною — build її не потребує).
- `docker.yml` — на push у `main`: збірка образу й публікація в GHCR з тегами `latest` і `sha-<короткий>`; кеш шарів (`type=gha`).
- Автодеплой на сервер — **поза межами** (поки людина запускає `deploy.sh` вручну; секретів SSH у GitHub не тримаємо).

### 8. Скрипти на сервері (в репо, `deploy/`)
- `deploy.sh [tag]` — `docker compose -f docker-compose.prod.yml pull app` → `up -d` → чекати `/healthz` до 60 с → вивести, яка версія працює;
  не дочекався — підказка, як відкотитись.
- `rollback.sh <tag>` — те саме з попереднім тегом `sha-…`.
- `restore.sh <файл>` — відновлення БД з дампу (із попередженням і підтвердженням `yes`), окремо — розпакування `media`.
- Скрипти — `bash`, `set -euo pipefail`, без секретів.

### 9. `docs/deploy.md` — інструкція для людини (українською, крок за кроком)
1. Підготовка сервера: користувач `deploy` з sudo, вхід лише за SSH-ключем, вимкнути вхід root і паролем, `ufw` (22, 80, 443),
   `unattended-upgrades`, `fail2ban`, swap 2 ГБ, Docker Engine + Compose plugin.
2. DNS: запис `A` на IP сервера (і `www`).
3. На сервері: клонувати лише `deploy/`, `docker-compose.prod.yml`, `Caddyfile` (або весь репо), створити `.env.production` з прикладу,
   `docker login ghcr.io` (токен з правом `read:packages`) — лише якщо пакет приватний.
4. Перший запуск: `deploy.sh` → `https://<домен>/admin` → створити адміна → менеджера → заповнити «Налаштування сайту», магазини, тексти сторінок.
5. Оновлення: мерж у `main` → дочекатися зеленого `docker.yml` → `deploy.sh`.
6. Відкат, відновлення з бекапу, де дивитися логи (`docker compose logs -f app`).
7. Перед відкриттям для покупців — чек-лист: тексти без `[ЗАПОВНИТИ]`, дані продавця, ключі НП і Telegram власників, тестове замовлення
   (Нова Пошта й самовивіз) з повідомленням у Telegram, `SITE_URL` на домен, **`SITE_INDEXING=on`**, Google Search Console
   (`GOOGLE_SITE_VERIFICATION` + надіслати `sitemap.xml`), PageSpeed Insights для головної, каталогу й товару.

## Тести й перевірка в репо
- Локально: `docker build` проходить; `docker compose -f docker-compose.prod.yml up` з `.env.production` на тестових значеннях
  і `SITE_DOMAIN=localhost` — Caddy з локальним сертифікатом, сайт відкривається, `/healthz` 200, на чистій БД міграції застосовуються,
  `/admin` пропонує створити першого користувача, завантажене фото переживає `docker compose restart app`.
- Бекап: ручний запуск контейнера бекапу створює дамп; `restore.sh` на чистій БД відновлює дані.
- `browser-checker`: сайт у контейнері на 375 і 1366 px — головна, каталог, товар з фото, оформлення до кроку підтвердження.
- `actionlint` (або перевірка синтаксису) для workflow; `shellcheck` для скриптів, якщо доступний.
- `tsc`, `lint`, `build`, `test` — зелені.

## Критерії готовності
- [ ] Образ збирається, працює від не-root, має healthcheck; `sharp` працює (завантажене фото має webp-розміри).
- [ ] Міграції застосовуються автоматично на старті; seed у продакшені не запускається.
- [ ] Postgres недоступна ззовні; назовні лише 80/443 (Caddy) і 22.
- [ ] Фото й БД у volumes і переживають перезапуск і оновлення образу.
- [ ] Щоденні бекапи БД і фото з ротацією; відновлення перевірене.
- [ ] CI на PR зелений; образ публікується в GHCR з тегами `latest` і `sha-…`.
- [ ] `deploy.sh`, `rollback.sh`, `restore.sh` і `docs/deploy.md` — людина може розгорнути сайт з нуля за інструкцією.
- [ ] `SITE_INDEXING` за замовчуванням порожній — перше розгортання закрите від пошуку.

## Поза межами
- Автодеплой з GitHub по SSH, кілька серверів, балансування, Kubernetes.
- Об'єктне сховище для фото (S3) замість диска — лише якщо колись буде кілька серверів.
- Моніторинг і алерти (Uptime Kuma, Sentry) — окреме завдання після запуску; поки `/healthz` + перевірка людиною.
- 2FA для персоналу й поштовий адаптер для скидання пароля — завдання 12 (безпека перед запуском).
