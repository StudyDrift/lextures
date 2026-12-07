#!/usr/bin/env bash
# Reset this repo to a fresh-clone / new-machine state.
#
# Removes:
#   - Docker containers, volumes (Postgres/RabbitMQ data, dev caches) and images for every local
#     compose stack (base, dev, full profile, observability, e2e)
#   - Dependencies: every node_modules/ in the repo
#   - Build output & caches: dist/, Go binaries, Air tmp, Tauri/Android build dirs, .cache/
#     (iOS DerivedData), test results, coverage, tsbuildinfo, www content cache
#   - Local data: data/, server/data/ and other uploaded course-file directories
#   - Locally installed artifacts: ~/.local/bin/lextures (make cli), /Applications/Lextures.app or
#     ~/.local/bin/Lextures (make desktop)
#
# Kept (deliberately — not reproducible from the repo):
#   - .env files and local mobile config        (remove too with CLEAN_ENV=1)
#   - Terraform state / tfvars under iac/, docs/marketing/, .claude/, Android release bundles
#   - Global tool caches (Go module/build cache, npm cache, Playwright browsers)
#
# Usage: make clean            (asks for confirmation)
#        make clean YES=1      (no prompt)
#        make clean CLEAN_ENV=1
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PATHS=(
  # Build output
  clients/web/dist
  clients/mcp/dist
  www/dist
  www/.content-cache
  server/bin
  server/server
  server/tmp
  clients/cli/lextures
  clients/desktop/src-tauri/target
  clients/desktop/src-tauri/gen
  clients/android/.gradle
  clients/android/build
  clients/android/app/build
  clients/android/local.properties
  clients/ios/Lextures.xcodeproj/project.xcworkspace/xcuserdata
  clients/web/.husky/_
  .cache
  # Test output
  e2e/test-results
  e2e/playwright-report
  test-results
  # Local data
  data
  server/data
  server/internal/service/introcourse/data
)

ENV_PATHS=(
  .env
  server/.env
  clients/mobile-dev.env
  clients/ios/Config/Development.local.xcconfig
)

INSTALLED=("$HOME/.local/bin/lextures")
case "$(uname -s)" in
  Darwin) INSTALLED+=("/Applications/Lextures.app") ;;
  Linux) INSTALLED+=("$HOME/.local/bin/Lextures") ;;
esac

echo "This resets the repo to a new-machine state:"
echo "  - docker compose down -v --rmi all for the base, dev, observability and e2e stacks"
echo "  - all node_modules/, build output, caches, test results and local data (data/, server/data/)"
echo "  - installed CLI / desktop app: ${INSTALLED[*]}"
if [[ "${CLEAN_ENV:-0}" == "1" ]]; then
  echo "  - env / local config: ${ENV_PATHS[*]}"
else
  echo "  (keeping .env files; pass CLEAN_ENV=1 to remove them)"
fi
if [[ "${YES:-0}" != "1" ]]; then
  read -r -p "Continue? [y/N] " reply
  [[ "$reply" =~ ^[Yy]$ ]] || { echo "Aborted."; exit 0; }
fi

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  echo "==> Removing Docker stacks, volumes and images"
  docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile full \
    down -v --rmi all --remove-orphans || true
  docker compose -f docker-compose.observability.yml down -v --rmi all --remove-orphans || true
  docker compose -f docker-compose.e2e.yml down -v --rmi all --remove-orphans || true
else
  echo "==> Docker not running — skipping container/volume/image cleanup"
fi

echo "==> Removing node_modules"
find . -name node_modules -type d -prune -not -path './.git/*' -exec rm -rf {} +

echo "==> Removing build output, caches and local data"
for p in "${PATHS[@]}"; do rm -rf "$p"; done
find . \( -name node_modules -o -name .git \) -prune -o \
  \( -name '*.tsbuildinfo' -o -name .eslintcache \) -type f -print0 | xargs -0 rm -f
find . -name .git -prune -o \( -name coverage -o -name .vite \) -type d -not -path './e2e/coverage' -print0 \
  | xargs -0 rm -rf

echo "==> Removing installed CLI / desktop app"
for p in "${INSTALLED[@]}"; do rm -rf "$p"; done

if [[ "${CLEAN_ENV:-0}" == "1" ]]; then
  echo "==> Removing env / local config files"
  for p in "${ENV_PATHS[@]}"; do rm -f "$p"; done
fi

echo "==> Done. To set up again: cp server/.env.example server/.env (if removed), then make dev."
