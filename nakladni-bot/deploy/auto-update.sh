#!/bin/sh
# Автодеплой: перевіряє GitHub і, якщо в master з'явилися нові коміти,
# оновлює код і перезбирає бота. Запускається з cron (див. install-auto-update.sh).
# Якщо збірка впаде — продовжить працювати попередня версія бота.
set -eu

BOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$BOT_DIR"

git fetch -q origin master
LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse origin/master)"
[ "$LOCAL" = "$REMOTE" ] && exit 0   # нічого нового — тихо виходимо

echo "$(date '+%F %T') оновлюю $(git rev-parse --short HEAD) -> $(git rev-parse --short origin/master)"
# --ff-only: лише "перемотати вперед". Якщо на сервері хтось правив код руками,
# оновлення зупиниться з помилкою в лозі, а не зітре чужі зміни.
git merge -q --ff-only origin/master
docker compose up -d --build
docker image prune -f >/dev/null   # прибрати старі образи, щоб не забивати диск
echo "$(date '+%F %T') готово"
