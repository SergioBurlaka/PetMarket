#!/usr/bin/env bash
# Відкат на попередню версію: deploy/rollback.sh sha-<7 символів коміту>
# Теги образів — GitHub → Packages → petmarket (або docker image ls на сервері).
# Відкат не скасовує міграції БД: якщо нова версія змінила схему, стара має з нею працювати
# (міграції лише додають поля), інакше — відновлення з бекапу (restore.sh).
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Використання: deploy/rollback.sh sha-<тег>" >&2
  exit 1
fi

TAG="$1"
echo "→ Відкат на $TAG. Щоб він пережив наступний deploy.sh без тегу, впишіть APP_TAG=$TAG у .env.production."
exec "$(dirname "${BASH_SOURCE[0]}")/deploy.sh" "$TAG"
