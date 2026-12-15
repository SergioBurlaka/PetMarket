# Розгортання My Pets Shop на VPS

Інструкція для людини: від порожнього сервера до працюючого сайту, оновлення, відкат і бекапи.
Сервер — VPS з **Ubuntu 24.04 LTS**, 2 vCPU / 4 ГБ RAM (OVHcloud чи hosting.in.ua — кроки однакові).

Як усе влаштовано:

- Образ застосунку збирає GitHub Actions (`.github/workflows/docker.yml`) після успішного CI на `main`
  (з того самого коміту, який CI перевірив; червоний CI — образу нема; ручний запуск **Docker image**
  → Run workflow збирає поточний `main` без перевірки CI) і кладе в
  GitHub Container Registry з тегами `latest` і `sha-<7 символів коміту>`.
- На сервері працює `docker-compose.prod.yml`: застосунок, Postgres 17, Caddy (HTTPS) і два сервіси бекапів.
  Назовні відкриті лише 80/443 (Caddy) і 22 (SSH); база й застосунок — лише у внутрішній мережі Docker.
- Оновлення — одна команда `deploy/deploy.sh`; автодеплою з GitHub нема (SSH-ключів у GitHub не тримаємо).
- Міграції БД застосовуються **автоматично на старті** застосунку. Seed (демо-товари) у продакшені не запускається.
- Дані живуть у volumes Docker: `pg_data` (БД), `media` (фото), `backups` (бекапи), `caddy_data` (сертифікати).
  Вони переживають перезапуск, оновлення образу й перезавантаження сервера.

Команди нижче виконуються на сервері, у теці `~/petmarket`, якщо не сказано інше.
`dc` — скорочення, яке задаємо на кроці 3:
`docker compose -f docker-compose.prod.yml --env-file .env.production`.

---

## 1. Підготовка сервера

Під root (перший вхід за даними хостингу):

```bash
# Оновлення системи й автоматичні оновлення безпеки
apt update && apt -y upgrade
apt -y install unattended-upgrades fail2ban ufw
dpkg-reconfigure -plow unattended-upgrades     # відповісти «Yes»

# Користувач deploy з sudo
adduser deploy
usermod -aG sudo deploy

# Ваш SSH-ключ для deploy (з root, якому хостинг уже поклав ключ; інакше вставте свій публічний ключ)
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh && chmod 700 /home/deploy/.ssh && chmod 600 /home/deploy/.ssh/authorized_keys
```

**Перевірте в новому вікні терміналу**, що `ssh deploy@<IP>` пускає за ключем і `sudo -v` працює. Лише тоді:

```bash
# Вхід лише за ключем, без root і паролів
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf >/dev/null <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
EOF
sudo systemctl restart ssh

# Брандмауер: лише SSH і веб
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp     # HTTP/3
sudo ufw enable

# Swap 2 ГБ (збірок на сервері нема, але Postgres + Node на 4 ГБ — із запасом)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

> Docker відкриває опубліковані порти контейнерів в обхід `ufw`. Тому в `docker-compose.prod.yml` порти має
> лише Caddy (80/443); у Postgres і застосунку `ports` нема — так і лишайте.

Docker Engine і Compose plugin (офіційний репозиторій Docker):

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt update
sudo apt -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker deploy      # вийти й зайти знову, щоб група застосувалась
docker compose version              # перевірка
```

Docker запускається разом із системою, а сервіси мають `restart: unless-stopped` — після перезавантаження
сервера сайт піднімається сам.

## 2. DNS

У панелі домену:

| Тип | Ім'я | Значення |
| :-- | :-- | :-- |
| `A` | `@` (або `staging`) | IP сервера |
| `A` | `www` (або `www.staging`) | IP сервера |

Зачекайте, поки `ping <домен>` покаже IP сервера: Caddy отримує сертифікат Let's Encrypt при першому запуску,
і без правильного DNS це не вдасться (після виправлення DNS досить `dc restart caddy`).

## 3. Файли на сервері

Серверу потрібні лише конфіги, не код: `docker-compose.prod.yml`, `Caddyfile`, тека `deploy/` і шаблон
`.env.production.example`. Найпростіше — скопіювати їх зі свого комп'ютера (з кореня репо):

```bash
ssh deploy@<IP> mkdir -p petmarket
scp -r docker-compose.prod.yml Caddyfile .env.production.example deploy deploy@<IP>:petmarket/
```

(Або `git clone` усього репо на сервер — тоді оновлення конфігів — `git pull`.)

На сервері:

```bash
cd ~/petmarket
chmod +x deploy/*.sh deploy/backup/*.sh   # лише після scp; у git-клоні біт виконання вже є
cp .env.production.example .env.production
chmod 600 .env.production
nano .env.production         # заповнити за коментарями в самому файлі
echo "alias dc='docker compose -f docker-compose.prod.yml --env-file .env.production'" >> ~/.bashrc && source ~/.bashrc
```

У `.env.production` обов'язково: `SITE_DOMAIN`, `POSTGRES_PASSWORD`, `DATABASE_URI` (з тим самим паролем),
новий `PAYLOAD_SECRET` (не з dev), `SITE_URL=https://<домен>`. **`SITE_INDEXING` лишіть порожнім** — перше
розгортання закрите від пошуковиків. Ключі Нової Пошти й Telegram — власників (можна додати пізніше
й перезапустити: `deploy/deploy.sh`). Пошту (`SMTP_*`, `MAIL_FROM`) — за розділом «Пошта» нижче.

**Застосунок не стартує**, якщо `PAYLOAD_SECRET` коротший за 32 символи або `SITE_URL` не починається з
`https://` — у `dc logs app` буде «[startup] Застосунок не запущено» з назвою змінної. Для перевірки
прод-стеку на своєму комп'ютері з `http://localhost` додайте у файл змінних `ALLOW_INSECURE_SITE_URL=1`;
**на сервері її не ставити.**

### Пошта (відновлення пароля персоналу)

Без пошти кнопка «Забули пароль?» в адмінці нічого не надішле: при старті в лозі буде попередження, а
забутий пароль менеджеру зможе змінити лише адмін (Адмінка → Користувачі). Щоб листи працювали:

1. Оберіть SMTP-провайдера для листів з сайту (транзакційна пошта: Brevo, Mailgun, Postmark, Amazon SES
   тощо, або SMTP поштової скриньки на вашому домені). Код від провайдера не залежить — потрібні лише
   адреса сервера, порт, логін і пароль.
2. У кабінеті провайдера додайте свій домен і **пропишіть у DNS записи SPF і DKIM**, які він покаже
   (TXT-записи; бажано й DMARC: `_dmarc` з `v=DMARC1; p=none`). Без них листи з `no-reply@<домен>`
   потраплятимуть у спам або не дійдуть.
3. У `.env.production`: `SMTP_HOST`, `SMTP_PORT` (587, або 465 з `SMTP_SECURE=true`), `SMTP_USER`,
   `SMTP_PASS`, `MAIL_FROM=My Pets Shop <no-reply@<домен>>` → `deploy/deploy.sh`.
4. Перевірка: `https://<домен>/admin/forgot` → свій email → лист «Відновлення пароля — My Pets Shop»,
   посилання веде на `https://<домен>/admin/reset/…`.

### Вхід персоналу

- Пароль — щонайменше 12 символів (при створенні, зміні й відновленні).
- Після 5 невірних паролів поспіль акаунт блокується на 15 хв. З одного IP — не більше 10 спроб входу за
  15 хв і 5 запитів відновлення пароля за годину.
- Зворотний бік блокування: будь-хто, хто знає email адміна, може навмисно заблокувати його на 15 хв.
  Якщо це трапляється — розблокувати може інший адмін (Користувачі → користувач → «Примусове
  розблокування»), або просто зачекати.
- Повідомлення про невірний пароль однакове для наявного й невідомого email. Лише вже заблокований акаунт
  отримує інше повідомлення («заблокований через велику кількість невдалих спроб») — так видно, що такий
  email існує. Це властивість будь-якого блокування акаунта; ліміт за IP зводить такий перебір до 2 email
  за 15 хв з одного IP. Прийнятний компроміс.
- Сесія закінчується після 8 год без активності в адмінці.
- **Двофакторний вхід (2FA) обов'язковий для всіх.** Після пароля адмінка просить 6-значний код із
  застосунку-автентифікатора на телефоні; перший вхід — екран налаштування з QR-кодом. Інструкція для
  персоналу — `docs/staff-2fa.md`, як це влаштовано — `docs/security.md`.

### Скидання 2FA (загублений телефон)

- **Менеджеру** скидає адмін: Адмінка → Користувачі → користувач → «Скинути 2FA». Під час наступного
  входу менеджер налаштує код заново. Свою 2FA так скинути не можна.
- **Адміну** (або коли адмін лише один) — командою на сервері:

  ```bash
  dc exec app node scripts/staff-reset-2fa.mjs <email>
  ```

  Скидаються лише поля 2FA цього користувача; виводиться лише email. Невідомий email — «не знайдено»,
  нічого не змінюється. Після цього вхід паролем → налаштування коду заново.
- Після 5 невірних кодів поспіль акаунт блокується на 15 хв, і скидання 2FA цього блокування **не знімає**:
  зачекайте 15 хв (або інший адмін — «Примусове розблокування»).
- **Секрет 2FA зберігається в базі незашифрованим.** Через API й адмінку його не прочитати, але хто
  отримав дамп БД чи бекап — отримав і секрети 2FA усього персоналу (пароль при цьому все одно потрібен).
  Тому бекапи зберігайте лише на сервері й у закритому сховищі (розділ 6), дампи нікому не пересилайте.
  Якщо бекап таки потрапив у чужі руки — змініть паролі й скиньте 2FA всім.

Паролі й секрети генеруйте лише з літер і цифр: `openssl rand -hex 32`. Символ `$` compose сприймає
як змінну, а `@`, `/`, `:` ламають `DATABASE_URI`. `POSTGRES_PASSWORD` діє лише при першому створенні
БД: пізніша заміна в файлі пароль у базі не змінює. Щоб змінити пароль, спершу
`dc exec postgres psql -U petmarket -c "ALTER USER petmarket PASSWORD '<новий>'"`, потім оновіть обидва
рядки в `.env.production` і виконайте `deploy/deploy.sh`.

Увесь `.env.production` потрапляє в контейнер застосунку, разом із ключами сховища бекапів
(`OFFSITE_S3_*`). Тож давайте цим ключам лише права на свій бакет, а не на весь акаунт сховища.

Вхід у GHCR **потрібен, лише якщо пакет образу приватний.** Зараз репозиторій і пакет публічні,
тож `docker compose pull` працює без входу, і цей крок можна пропустити.

Якщо пакет приватний: на GitHub → Settings → Developer settings → Personal access tokens (classic) →
токен **лише з правом `read:packages`**. На сервері:

```bash
docker login ghcr.io -u <ваш логін GitHub>     # пароль — цей токен
```

## 4. Перший запуск

```bash
deploy/deploy.sh
```

Скрипт завантажить образ, підніме всі сервіси й дочекається `/healthz`. Першого разу застосунок створює
схему БД міграціями (видно в `dc logs app`: «Migrating … Migrated»), тому старт довший.

Далі в браузері:

1. `https://<домен>/admin` → Payload пропонує **створити першого користувача** — це адміністратор
   (власник). Надійний пароль, у менеджер паролів. Одразу після цього — **налаштування 2FA**: QR-код
   сканується застосунком-автентифікатором на телефоні (`docs/staff-2fa.md`).
2. Адмінка → Користувачі → створити менеджерів (роль «Менеджер»). Кожен при першому вході налаштує 2FA
   на своєму телефоні.
3. Заповнити **Налаштування сайту** (телефон, Instagram, дані продавця), **Магазини**, тексти сторінок
   (Доставка, Про нас, Повернення, Політика конфіденційності, Умови).
4. Додати категорії, тварин, бренди, товари з фото.

## 5. Оновлення

1. Мерж PR у `main` на GitHub.
2. У вкладці Actions спершу проходить **CI**, потім стартує **Docker image**. Дочекатися, поки обидва
   зелені (кілька хвилин). Впав CI — образу нема, на сервері лишається попередня версія.
3. На сервері: `deploy/deploy.sh`.

### Захист main (один раз, на GitHub)

Щоб у `main` не потрапляв код із червоним CI: GitHub → репозиторій → Settings → Rules → Rulesets →
New branch ruleset:

- Target: `main`, Enforcement status: **Active**.
- **Require a pull request before merging.**
- **Require status checks to pass** → додати перевірку `checks` (job з `ci.yml`).
- **Block force pushes.**

Міграції нової версії застосуються на старті самі. Двох одночасних стартів не буває: `up -d` спершу зупиняє
старий контейнер, потім запускає новий (кілька секунд простою — нормально).

Змінили `docker-compose.prod.yml`, `Caddyfile` чи скрипти в репо — скопіюйте їх на сервер (крок 3)
перед `deploy/deploy.sh`.

## 6. Відкат, відновлення, логи

**Відкат** на попередню версію (теги — GitHub → Packages → petmarket, або `docker image ls`):

```bash
deploy/rollback.sh sha-1a2b3c4
```

Щоб наступний `deploy/deploy.sh` без тегу не повернув `latest`, впишіть цей тег у `APP_TAG` у `.env.production`,
а після виправлення — знову `latest`. Відкат не скасовує міграцій: міграції лише додають поля, тож попередня
версія з новою схемою працює. Якщо ні — відновлення БД з бекапу, зробленого до оновлення.

**Бекапи** робляться самі щодня:

- БД — о 00:00 UTC (`db-backup`): `daily/` (7 днів), `weekly/` (4 тижні), `monthly/` (3 місяці);
- фото — о 00:30 UTC (`media-backup`): `media/daily|weekly|monthly/` з тією ж ротацією;
- **поза сервер** — якщо в `.env.production` задано `OFFSITE_REMOTE` і ключі S3-сумісного сховища (OVH Object Storage,
  Backblaze B2): після архіву фото вся тека бекапів копіюється туди, копії старші за `OFFSITE_KEEP_DAYS` видаляються.
  **Без цього бекапи лише на тому самому диску** — загибель сервера забере їх разом із сайтом.

Перевірити й зробити бекап вручну (напр. перед ризикованою зміною):

```bash
deploy/restore.sh --list                                   # що є
dc exec db-backup /backup.sh                               # дамп БД зараз
dc exec media-backup /bin/sh /scripts/media-backup.sh      # архів фото зараз (+ копія поза сервер)
```

**Відновлення** (замінює ПОТОЧНІ дані; скрипт питає `yes`, зупиняє застосунок і запускає його знову):

```bash
deploy/restore.sh daily/petmarket-20261204.sql.gz          # БД
deploy/restore.sh media/daily/media-2026-12-04.tar.gz      # фото
```

Файл можна вказати й шляхом на диску сервера (напр. завантажений зі сховища). БД і фото відновлюються
окремо — зазвичай обидва з того самого дня.

**Логи:**

```bash
dc logs -f app            # застосунок (Ctrl+C — вийти)
dc logs --tail 100 caddy  # HTTPS, сертифікати
dc ps                     # стан сервісів (app — healthy)
```

Логи обмежені (3 файли по 10 МБ на сервіс) і диск не заповнять.

### Важливо про базу даних

- **Бойову БД ніколи не підключати до застосунку в режимі розробки** (`npm run dev` з `DATABASE_URI` продакшену).
  У dev Payload синхронізує схему напряму (push) і робить у таблиці міграцій позначку; після неї міграції на
  старті чекатимуть підтвердження в терміналі, якого в контейнері нема, — застосунок не запуститься.
  Так само dev-базу розробника не можна «переносити» на сервер: на сервер — лише дамп продакшену (`restore.sh`).
- Нові міграції створює розробник (`npm run migrate:create`) і комітить разом зі зміною колекцій; на сервері
  їх запускати не треба — застосовуються на старті.
- Міграція впала — контейнер `app` перезапускається по колу; причина — у `dc logs app`. Відкат —
  `deploy/rollback.sh` на попередній тег (і за потреби відновлення БД з бекапу).

## 7. Перед відкриттям для покупців — чек-лист

- [ ] Тексти сторінок без `[ЗАПОВНИТИ]`; дані продавця в «Налаштуваннях сайту» заповнені.
- [ ] Магазини: адреси, графік, телефони, координати.
- [ ] `NP_API_KEY` власників; `TELEGRAM_BOT_TOKEN` і `TELEGRAM_CHAT_ID` групи магазину.
- [ ] Тестове замовлення з **Новою Поштою** і з **самовивозом** — обидва прийшли в Telegram-групу й видно в адмінці;
      потім скасувати їх в адмінці.
- [ ] Бекапи поза сервер (`OFFSITE_REMOTE`) налаштовані; `deploy/restore.sh --list` показує свіжі дампи.
- [ ] `SITE_URL=https://<бойовий домен>` (без `/` у кінці); `ALLOW_INSECURE_SITE_URL` у файлі нема.
- [ ] Пошта: SPF і DKIM домену налаштовані, «Забули пароль?» надсилає лист (розділ «Пошта»).
- [ ] **`SITE_INDEXING=on`** у `.env.production` → `deploy/deploy.sh`. Перевірка: `https://<домен>/robots.txt` —
      `Allow: /` і рядок `Sitemap:`.
- [ ] Google Search Console: додати домен, код підтвердження — у `GOOGLE_SITE_VERIFICATION` → `deploy/deploy.sh` →
      «Підтвердити»; надіслати `https://<домен>/sitemap.xml`.
- [ ] PageSpeed Insights (pagespeed.web.dev) для головної, каталогу й сторінки товару — без червоних оцінок.
