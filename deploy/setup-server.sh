#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu 22.04/24.04 VM (AWS EC2/Lightsail or Azure VM).
# Installs Node + Caddy, creates a service user, and runs Rebel Canning behind HTTPS.
#
# Run ON THE SERVER:   sudo bash setup-server.sh [your.domain.com]
# With no domain it uses <public-ip>.sslip.io, which still gets a real HTTPS certificate.
set -euo pipefail

if [[ $EUID -ne 0 ]]; then echo "Run with sudo." >&2; exit 1; fi

APP_DIR=/opt/rebel-canning
DATA_DIR=/var/lib/rebel-canning
ENV_FILE=/etc/rebel-canning.env

DOMAIN="${1:-}"
if [[ -z "$DOMAIN" ]]; then
  IP=$(curl -fsS https://checkip.amazonaws.com | tr -d '[:space:]')
  DOMAIN="${IP//./-}.sslip.io"
fi
echo "==> Domain: $DOMAIN"

echo "==> Installing Node 22 and Caddy"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg debian-keyring debian-archive-keyring apt-transport-https rsync
if ! command -v node >/dev/null || [[ $(node -v | cut -d. -f1 | tr -d v) -lt 18 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
if ! command -v caddy >/dev/null; then
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

echo "==> Service user and folders"
id rebel >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin rebel
mkdir -p "$APP_DIR" "$DATA_DIR"
chown rebel:rebel "$DATA_DIR"
# The deploying (ssh) user owns the code so push.sh can rsync without sudo.
DEPLOY_USER="${SUDO_USER:-root}"
chown -R "$DEPLOY_USER":"$DEPLOY_USER" "$APP_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
  # Only a salted hash of the admin key is stored. The key itself is printed once, at the end.
  KEY=$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
  HASH=$(KEY="$KEY" node -e 'const c=require("crypto");const s=c.randomBytes(16);process.stdout.write("scrypt:"+s.toString("base64")+":"+c.scryptSync(process.env.KEY,s,32).toString("base64"))')
  cat > "$ENV_FILE" <<EOF
# Rebel Canning settings. Edit, then: sudo systemctl restart rebel-canning
HOST=127.0.0.1
PORT=3000
DATA_FILE=$DATA_DIR/data.json
# Hash of the admin key. For a new key run "npm run admin-key" locally and paste the hash line here.
ADMIN_KEY_HASH=$HASH
# MS_PER_DAY=60000
# BASE_DAYS=10
EOF
  chmod 640 "$ENV_FILE"
  chown root:rebel "$ENV_FILE"
  NEW_KEY="$KEY"
fi

echo "==> systemd service"
cat > /etc/systemd/system/rebel-canning.service <<EOF
[Unit]
Description=Rebel Canning
After=network-online.target
Wants=network-online.target

[Service]
User=rebel
WorkingDirectory=$APP_DIR
EnvironmentFile=$ENV_FILE
ExecStart=/usr/bin/node server/index.js
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$DATA_DIR
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable rebel-canning >/dev/null

echo "==> Caddy (HTTPS reverse proxy)"
# Don't clobber a box whose routing is managed elsewhere (e.g. the metaverse.fail repo).
if [[ -f /etc/caddy/Caddyfile ]] && ! grep -q "^:80" /etc/caddy/Caddyfile; then
  echo "    /etc/caddy/Caddyfile is already customized; leaving it alone. Route your domain to 127.0.0.1:3000."
else
cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN {
	encode gzip
	reverse_proxy 127.0.0.1:3000 {
		flush_interval -1
	}
}
EOF
systemctl reload caddy || systemctl restart caddy
fi

if [[ -f "$APP_DIR/server/index.js" ]]; then
  systemctl restart rebel-canning
  echo "==> Started."
else
  echo "==> Code not uploaded yet. Run deploy/push.sh from your computer next."
fi

echo
echo "Done. Game:  https://$DOMAIN"
echo "      Admin: https://$DOMAIN/admin"
if [[ -n "${NEW_KEY:-}" ]]; then
  echo
  echo "      ADMIN KEY: $NEW_KEY"
  echo "      Save it now. The server keeps only a hash, so it can't be shown again."
fi
