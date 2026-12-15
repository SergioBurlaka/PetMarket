# 11a. Образ у GHCR — тільки після зеленого CI

Фікс за результатами задачі 11. Гілка: `fix/11a-ci-gated-image` від `main`.

## Проблема
`docker.yml` запускається на `push` у `main` паралельно з `ci.yml`. Якщо CI впаде (типи, лінт, тести, збірка),
образ `latest` і `sha-…` однаково з'явиться в GHCR, і `deploy/deploy.sh` може поставити на сервер зламаний код.

## Що зробити

### 1. Тригер `docker.yml`
- Замінити `on.push` на `on.workflow_run`:
  - `workflows: [CI]` (точна назва з `ci.yml`, поле `name: CI`);
  - `types: [completed]`;
  - `branches: [main]`.
- `workflow_dispatch` залишити (ручне перезбирання).
- Job `image` запускати лише так:
  `if: github.event_name == 'workflow_dispatch' || (github.event.workflow_run.conclusion == 'success' && github.event.workflow_run.event == 'push')`.
  Друга умова відсікає CI, запущений на PR (у `workflow_run` гілка PR теж може бути `main`).

### 2. Правильний коміт
- `actions/checkout@v4` з `ref: ${{ github.event.workflow_run.head_sha || github.sha }}`.
  Без цього `workflow_run` збере останній коміт `main`, а не той, який пройшов CI.
- Тег `sha-…` має бути від цього ж коміту. `docker/metadata-action` за замовчуванням бере `github.sha`,
  тож для `type=sha` передати значення явно: `type=raw,value=sha-<перші 7 символів head_sha>`
  (порахувати окремим кроком у `$GITHUB_OUTPUT`, як уже зроблено для назви образу).
- `latest` ставити, як і раніше, тільки для `main`. Увага: у `workflow_run` `{{is_default_branch}}` може
  працювати не так, як на push, тож краще `enable=true` (job і так запускається лише для main).

### 3. Документація
- Коментар на початку `docker.yml`: «після успішного CI на main».
- `docs/deploy.md`: розділ про образ — те саме. Додати абзац «Захист main» з кроками для людини
  (див. нижче), щоб він був у репо, а не тільки в чаті.

## Що робить людина (не Claude Code)
GitHub → Settings → Rules → Rulesets → New branch ruleset:
- Target: `main`, Enforcement: Active.
- Require a pull request before merging.
- Require status checks to pass → додати перевірку `checks` (job з `ci.yml`).
- Block force pushes.

## Перевірка
- `npm run lint:gha` (actionlint) — без помилок.
- Unit/збірка не змінюються, але повний набір перевірок прогнати.
- Після мержу в GitHub → Actions: спочатку відпрацьовує CI, потім стартує «Docker image»;
  тег `sha-…` в GHCR збігається з комітом мержу.
- Тест «червоного» CI вручну не роблю: умова в `if` перевіряється рев'ю.

## Поза задачею
`serverURL` і `csrf` у Payload — задача 12 (безпека).
