#!/bin/sh
# Разове налаштування деплою з GitHub на сервері:
#   sudo sh deploy/setup-github-deploy.sh
#
# Що робить:
#   1. Створює окремий SSH-ключ для GitHub.
#   2. Дозволяє цьому ключу ЛИШЕ запуск deploy/auto-update.sh
#      (forced command + restrict: ні shell, ні тунелів, ні інших команд).
#   3. Друкує два значення, які треба вставити в секрети репозиторію на GitHub.
set -eu

SCRIPT="$(cd "$(dirname "$0")" && pwd)/auto-update.sh"
REPO_ROOT="$(git -C "$(dirname "$SCRIPT")" rev-parse --show-toplevel)"
KEY_DIR="$HOME/.ssh"
KEY="$KEY_DIR/github-deploy-nakladni-bot"

mkdir -p "$KEY_DIR" && chmod 700 "$KEY_DIR"
[ -f "$KEY" ] || ssh-keygen -q -t ed25519 -N '' -C 'github-deploy-nakladni-bot' -f "$KEY"

# Ключ може лише запустити оновлення (flock — щоб два оновлення не йшли одночасно).
LINE="command=\"flock /tmp/nakladni-bot-update.lock sh $SCRIPT\",restrict $(cat "$KEY.pub")"
touch "$KEY_DIR/authorized_keys" && chmod 600 "$KEY_DIR/authorized_keys"
grep -vF 'github-deploy-nakladni-bot' "$KEY_DIR/authorized_keys" > "$KEY_DIR/authorized_keys.tmp" || true
echo "$LINE" >> "$KEY_DIR/authorized_keys.tmp"
mv "$KEY_DIR/authorized_keys.tmp" "$KEY_DIR/authorized_keys"

# Якщо репозиторій склонував інший користувач — щоб git не скаржився на "dubious ownership".
git config --global --add safe.directory "$REPO_ROOT"

echo
echo "✅ Готово. Передай власнику репозиторію ці значення для секретів GitHub:"
echo
echo "DEPLOY_USER = $(id -un)"
echo "DEPLOY_HOST = <IP або домен цього сервера>"
echo
echo "DEPLOY_SSH_KEY (усе між рядками, разом з BEGIN/END):"
echo "----------------------------------------"
cat "$KEY"
echo "----------------------------------------"
echo
echo "DEPLOY_KNOWN_HOSTS:"
echo "----------------------------------------"
# Публічні ключі самого сервера — щоб GitHub був певен, що підключається саме сюди.
for f in /etc/ssh/ssh_host_*_key.pub; do
  [ -f "$f" ] && awk '{print "<IP або домен сервера> " $1 " " $2}' "$f"
done
echo "----------------------------------------"
echo "(у DEPLOY_KNOWN_HOSTS заміни <IP або домен сервера> на те саме, що в DEPLOY_HOST)"
