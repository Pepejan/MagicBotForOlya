#!/bin/sh
# Разове налаштування автодеплою на сервері:
#   sudo sh deploy/install-auto-update.sh
# Додає в cron перевірку оновлень кожні 5 хвилин і одразу запускає першу.
set -eu

SCRIPT="$(cd "$(dirname "$0")" && pwd)/auto-update.sh"
LOG=/var/log/nakladni-bot-update.log
# flock — щоб дві перевірки не запустилися одночасно, якщо збірка йде довго.
LINE="*/5 * * * * flock -n /tmp/nakladni-bot-update.lock sh $SCRIPT >> $LOG 2>&1"

# Cron працює від root, а репозиторій міг бути склонований іншим користувачем —
# без цього git відмовиться працювати ("dubious ownership").
git config --global --add safe.directory "$(git -C "$(dirname "$SCRIPT")" rev-parse --show-toplevel)"

# Додаємо рядок у crontab (старий такий самий, якщо був, замінюємо).
( crontab -l 2>/dev/null | grep -vF "$SCRIPT" || true; echo "$LINE" ) | crontab -

echo "✅ Автодеплой увімкнено: перевірка кожні 5 хвилин, лог — $LOG"
echo "Перша перевірка зараз:"
sh "$SCRIPT"
