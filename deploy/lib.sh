#!/usr/bin/env bash
# Спільне для deploy.sh, rollback.sh і restore.sh: шляхи, виклик compose, очікування /healthz.
# Скрипти запускаються з будь-якої теки; файли (compose, Caddyfile, .env.production) — у корені
# репо на сервері, на рівень вище за deploy/.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.prod.yml"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env.production}"
HEALTH_TIMEOUT=60

compose() {
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" "$@"
}

require_env_file() {
  if [[ ! -f "$ENV_FILE" ]]; then
    echo "Нема $ENV_FILE — створіть його з .env.production.example (docs/deploy.md)." >&2
    exit 1
  fi
}

# Значення змінної з .env.production (без виконання файлу як скрипта). Нема рядка — порожньо,
# а не помилка (інакше set -e тихо зупинить скрипт). Лапки по краях знімаються, як це робить compose.
env_value() {
  local value
  value="$({ grep -E "^$1=" "$ENV_FILE" || true; } | tail -n 1 | cut -d= -f2-)"
  value="${value%$'\r'}"
  if [[ "$value" =~ ^\"(.*)\"$ || "$value" =~ ^\'(.*)\'$ ]]; then
    value="${BASH_REMATCH[1]}"
  fi
  printf '%s' "$value"
}

# Чекати, поки застосунок відповість 200 на /healthz (запит зсередини контейнера — порт назовні закритий)
wait_healthy() {
  local deadline=$((SECONDS + HEALTH_TIMEOUT))
  until compose exec -T app node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; do
    if ((SECONDS >= deadline)); then
      return 1
    fi
    sleep 2
  done
}

# Який образ реально працює: тег і digest
running_version() {
  local id
  id="$(compose ps -q app)"
  docker inspect --format '{{.Config.Image}}  ({{.Image}})' "$id"
}
