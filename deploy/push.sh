#!/usr/bin/env bash
# Upload the game to the server and restart it. Run FROM YOUR COMPUTER, in the project folder.
#
#   deploy/push.sh ubuntu@1.2.3.4                 # first time also runs setup-server.sh
#   deploy/push.sh ubuntu@1.2.3.4 -i ~/key.pem    # extra args go to ssh (e.g. your key file)
#   REBEL_DOMAIN=jars.example.com deploy/push.sh ubuntu@1.2.3.4
#
# The shelf (data.json on the server) is never touched by a push.
set -euo pipefail

TARGET="${1:?Usage: deploy/push.sh user@host [ssh options]}"
shift
SSH_OPTS=("$@")
SSH=(ssh "${SSH_OPTS[@]}" -o StrictHostKeyChecking=accept-new)
cd "$(dirname "$0")/.."

if ! "${SSH[@]}" "$TARGET" 'test -f /etc/systemd/system/rebel-canning.service'; then
  echo "==> First deploy: setting up the server"
  scp "${SSH_OPTS[@]}" -o StrictHostKeyChecking=accept-new deploy/setup-server.sh "$TARGET":/tmp/setup-server.sh
  "${SSH[@]}" -t "$TARGET" "sudo bash /tmp/setup-server.sh ${REBEL_DOMAIN:-}"
fi

echo "==> Uploading"
rsync -az --delete \
  -e "${SSH[*]}" \
  --exclude .git --exclude node_modules --exclude data.json --exclude 'data.json.tmp' \
  --exclude .claude --exclude .DS_Store --exclude '.env*' \
  ./ "$TARGET":/opt/rebel-canning/

echo "==> Restarting"
"${SSH[@]}" "$TARGET" 'sudo systemctl restart rebel-canning && for i in $(seq 15); do curl -fsS http://127.0.0.1:3000/healthz >/dev/null 2>&1 && break; sleep 1; done && curl -fsS http://127.0.0.1:3000/healthz >/dev/null && echo "Healthy." && grep -m1 -E "^[a-z0-9].*[{]" /etc/caddy/Caddyfile | cut -d" " -f1 | tr -d "," | sed "s|^|Live at https://|; s|metaverse.fail$|metaverse.fail/cans/|"'
