#!/usr/bin/env bash
# Розгорнути або оновити сайт: deploy/deploy.sh [тег]
#   тег — latest (за замовчуванням, або APP_TAG з .env.production) чи sha-<7 символів коміту>.
# Завантажує образ, перезапускає застосунок (міграції БД застосовуються на старті), чекає /healthz.
set -euo pipefail

# shellcheck source=deploy/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env_file

APP_TAG="${1:-$(env_value APP_TAG)}"
export APP_TAG="${APP_TAG:-latest}"

echo "→ Образ: тег $APP_TAG"
compose pull --quiet app
# up -d спершу зупиняє старий контейнер застосунку, потім запускає новий — двох одночасних
# стартів (і міграцій) не буває. Решта сервісів піднімається, якщо ще не працює.
compose up -d --quiet-pull

echo "→ Чекаю /healthz (до $HEALTH_TIMEOUT с)…"
if wait_healthy; then
  echo "✓ Працює: $(running_version)"
else
  echo "✗ Застосунок не відповів за $HEALTH_TIMEOUT с." >&2
  echo "  Логи:     docker compose -f docker-compose.prod.yml --env-file .env.production logs --tail 100 app" >&2
  echo "  Відкат:   deploy/rollback.sh sha-<попередній тег>  (теги — у GitHub → Packages → petmarket)" >&2
  exit 1
fi
