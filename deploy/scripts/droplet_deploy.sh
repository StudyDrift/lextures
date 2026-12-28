#!/usr/bin/env bash
# Runs on the droplet as /usr/local/bin/lextures-deploy (forced command of the
# GitHub Actions deploy key). The git SHA arrives as the SSH command and
# docker-compose.droplet.yml on stdin. Install changes to this file by hand.
set -euo pipefail
sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "expected a full git SHA" >&2; exit 1; }
cd /opt/lextures
exec 9> .deploy.lock
flock -w 600 9

cat > docker-compose.next.yml
IMAGE_TAG="$sha" docker compose -f docker-compose.next.yml config -q < /dev/null
IMAGE_TAG="$sha" docker compose -f docker-compose.next.yml pull -q < /dev/null

/usr/local/bin/lextures-backup < /dev/null
prev="$(sed -n 's/^IMAGE_TAG=//p' .env)"
cp -p docker-compose.yml docker-compose.prev.yml
mv docker-compose.next.yml docker-compose.yml
sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$sha/" .env

if docker compose up -d --remove-orphans --wait --wait-timeout 420 < /dev/null \
  && curl -fsSk --retry 10 --retry-delay 2 --retry-all-errors https://127.0.0.1/health/ready; then
  docker image prune -af --filter "until=168h" > /dev/null
  echo; echo "deployed $sha"
else
  # Restores the previous images and compose file. Database migrations are not undone.
  echo "deploy of $sha failed, returning to $prev" >&2
  docker compose logs server --tail 40 < /dev/null >&2 || true
  mv docker-compose.prev.yml docker-compose.yml
  sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$prev/" .env
  docker compose up -d --remove-orphans --wait --wait-timeout 420 < /dev/null
  exit 1
fi
