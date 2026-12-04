#!/usr/bin/env bash
# Відновлення з бекапу: deploy/restore.sh <файл>
#   *.sql.gz — дамп БД (сервіс db-backup), *.tar.gz — архів фото (сервіс media-backup).
#   Файл — шлях на сервері або шлях усередині volume бекапів, напр.:
#     deploy/restore.sh daily/petmarket-20261204.sql.gz
#     deploy/restore.sh media/daily/media-2026-12-04.tar.gz
#   Список бекапів: deploy/restore.sh --list
# ПОТОЧНІ дані (уся БД або всі фото) буде ЗАМІНЕНО — скрипт питає підтвердження.
set -euo pipefail

# shellcheck source=deploy/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env_file

PROJECT=petmarket-prod
HELPER_IMAGE=alpine:3

if [[ $# -ne 1 ]]; then
  echo "Використання: deploy/restore.sh <файл.sql.gz | файл.tar.gz> | --list" >&2
  exit 1
fi

# Вміст volume бекапів (read-only). Без -i: контейнер не читає stdin скрипта (там — відповідь «yes»)
in_backups() {
  docker run --rm -v "${PROJECT}_backups:/backups:ro" "$HELPER_IMAGE" "$@"
}

if [[ "$1" == "--list" ]]; then
  in_backups sh -c 'cd /backups && find . -type f \( -name "*.sql.gz" -o -name "*.tar.gz" \) | sort'
  exit 0
fi

FILE="$1"

# Вміст бекапу в stdout: з диска сервера або з volume бекапів
read_backup() {
  if [[ -f "$FILE" ]]; then
    cat "$FILE"
  else
    in_backups cat "/backups/${FILE#/backups/}"
  fi
}

if ! read_backup | gzip -t 2>/dev/null; then
  echo "Не знайдено або пошкоджено: $FILE (список — deploy/restore.sh --list)" >&2
  exit 1
fi

case "$FILE" in
  *.sql.gz) KIND=db ;;
  *.tar.gz) KIND=media ;;
  *)
    echo "Невідомий тип: $FILE (очікується .sql.gz або .tar.gz)" >&2
    exit 1
    ;;
esac

if [[ "$KIND" == db ]]; then
  echo "УВАГА: усю поточну БД буде видалено й замінено дампом $FILE."
else
  echo "УВАГА: усі поточні фото буде видалено й замінено архівом $FILE."
fi
read -r -p "Продовжити? Введіть yes: " answer
if [[ "$answer" != "yes" ]]; then
  echo "Скасовано."
  exit 1
fi

echo "→ Зупиняю застосунок"
compose stop app
# Що б не сталося далі — застосунок запуститься знову (при збої відновлення БД — зі старими даними)
trap 'compose up -d app >/dev/null 2>&1 || true' EXIT

if [[ "$KIND" == db ]]; then
  DB_USER="$(env_value POSTGRES_USER)"
  DB_NAME="$(env_value POSTGRES_DB)"
  echo "→ Замінюю схему public дампом (одна транзакція: помилка — і БД лишається як була)"
  {
    printf 'SET client_min_messages TO warning;\nDROP SCHEMA public CASCADE;\nCREATE SCHEMA public AUTHORIZATION "%s";\n' "$DB_USER"
    read_backup | gunzip
  } | compose exec -T postgres psql -1 -v ON_ERROR_STOP=1 -q -U "$DB_USER" -d "$DB_NAME" >/dev/null
else
  echo "→ Замінюю фото"
  read_backup | docker run --rm -i -v "${PROJECT}_media:/media" "$HELPER_IMAGE" \
    sh -c 'find /media -mindepth 1 -delete && tar -xzf - -C /media'
fi

echo "→ Запускаю застосунок"
trap - EXIT
compose up -d app
if wait_healthy; then
  echo "✓ Відновлено, працює: $(running_version)"
else
  echo "✗ Після відновлення застосунок не відповідає — дивіться логи: compose logs --tail 100 app" >&2
  exit 1
fi
