#!/usr/bin/env bash
# Бэкап MongoDB прод-стека: mongodump из контейнера, gzip, ротация 14 дней.
#
# Использование на прод-хосте:
#   cp .env.prod.example .env   # MONGO_USER / MONGO_PASSWORD заданы
#   scripts/backup.sh
# Расписание (cron, каждый день в 03:30):
#   30 3 * * *  cd /srv/shityo && scripts/backup.sh >> backups/backup.log 2>&1
set -euo pipefail

cd "$(dirname "$0")/.."
COMPOSE="docker compose -f docker-compose.prod.yml"
BACKUP_DIR="${BACKUP_DIR:-backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"

# Команды compose читают пароль из .env; внутрь контейнера он проброшен
# как переменная окружения Mongo.
[ -f .env ] || { echo ".env not found: cp .env.prod.example .env first" >&2; exit 1; }
mkdir -p "$BACKUP_DIR"

# shellcheck disable=SC1091
set -a; . ./.env; set +a
: "${MONGO_USER:?MONGO_USER is not set in .env}"
: "${MONGO_PASSWORD:?MONGO_PASSWORD is not set in .env}"

stamp="$(date +%Y%m%d-%H%M%S)"
archive="$BACKUP_DIR/shityo-mongo-$stamp.archive.gz"

$COMPOSE exec -T mongo mongodump \
    --username "$MONGO_USER" --password "$MONGO_PASSWORD" \
    --authenticationDatabase admin \
    --archive --gzip --db shityo > "$archive"

# Пустой или обрезанный дамп хуже, чем явный отказ.
[ -s "$archive" ] || { echo "backup failed: $archive is empty" >&2; exit 1; }
gzip -t "$archive"

find "$BACKUP_DIR" -name 'shityo-mongo-*.archive.gz' -mtime "+$RETENTION_DAYS" -delete
echo "backup ok: $archive ($(du -h "$archive" | cut -f1))"
