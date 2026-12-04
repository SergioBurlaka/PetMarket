#!/bin/sh
# Щоденний архів фото (volume media) з ротацією і, якщо задано OFFSITE_REMOTE, копія всіх бекапів
# (дампи БД + архіви фото) у S3-сумісне сховище через rclone.
# Запускається cron-ом у сервісі media-backup (docker-compose.prod.yml); вручну:
#   docker compose -f docker-compose.prod.yml --env-file .env.production exec media-backup /bin/sh /scripts/media-backup.sh
# Образ rclone/rclone — Alpine, тож тут POSIX sh (busybox), не bash.
set -eu

MEDIA_DIR=/media
DEST=/backups/media
KEEP_DAYS=${BACKUP_KEEP_DAYS:-7}
KEEP_WEEKS=${BACKUP_KEEP_WEEKS:-4}
KEEP_MONTHS=${BACKUP_KEEP_MONTHS:-3}

mkdir -p "$DEST/daily" "$DEST/weekly" "$DEST/monthly"

file="$DEST/daily/media-$(date +%F).tar.gz"
# Спершу у тимчасовий файл: обірваний архів не підміняє попередній
tar -czf "$file.tmp" -C "$MEDIA_DIR" .
mv "$file.tmp" "$file"

# Тижнева копія — у неділю, місячна — 1-го числа. Жорстке посилання: місця не займає
if [ "$(date +%u)" = 7 ]; then
  ln -f "$file" "$DEST/weekly/media-$(date +%G-W%V).tar.gz"
fi
if [ "$(date +%d)" = 01 ]; then
  ln -f "$file" "$DEST/monthly/media-$(date +%Y-%m).tar.gz"
fi

# Лишити найновіші N архівів у теці (імена з датою — сортування за іменем = за часом)
prune() {
  find "$1" -maxdepth 1 -type f -name 'media-*.tar.gz' | sort -r | tail -n +"$(($2 + 1))" | xargs -r rm -f
}
prune "$DEST/daily" "$KEEP_DAYS"
prune "$DEST/weekly" "$KEEP_WEEKS"
prune "$DEST/monthly" "$KEEP_MONTHS"

echo "[media-backup] $(date '+%F %T') архів: $file"

# Поза сервер. copy, а не sync: якщо бекапи на сервері зникнуть, у сховищі вони лишаться.
# Старі копії у сховищі видаляються за віком (OFFSITE_KEEP_DAYS, за замовчуванням 100 днів).
if [ -n "${OFFSITE_REMOTE:-}" ]; then
  rclone copy /backups "$OFFSITE_REMOTE"
  rclone delete --min-age "${OFFSITE_KEEP_DAYS:-100}d" "$OFFSITE_REMOTE"
  echo "[media-backup] $(date '+%F %T') скопійовано в $OFFSITE_REMOTE"
else
  echo "[media-backup] OFFSITE_REMOTE порожній — бекапи лише на цьому сервері"
fi
