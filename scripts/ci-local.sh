#!/usr/bin/env bash
#
# The CI surface, run locally against the checkout in front of you.
#
# The important line is `CI=1`: Playwright's config reuses an existing server locally but starts a
# fresh one when CI is set. That is the difference between a green local run and a red CI run — a
# reused server may still hold an old database, an old build, or a lock from the previous test.
#
#   npm run ci:local                 # npm ci, every check, the whole browser matrix
#   npm run ci:local -- --no-install # same, without reinstalling node_modules
#   npm run ci:local -- --docker    # also build and prove the image, on a private port/volume
#
# Stop any running dev or test server first: a fresh CI server cannot bind a port somebody else
# already holds.
set -euo pipefail
cd "$(dirname "$0")/.."

install=1
docker=0
for arg in "$@"; do
  case "$arg" in
    --no-install) install=0 ;;
    --docker) docker=1 ;;
    *)
      printf 'Unknown option: %s\n' "$arg" >&2
      exit 2
      ;;
  esac
done

export CI=1

step() {
  printf '\n==> %s\n' "$1"
  shift
  "$@"
}

if [ "$install" -eq 1 ]; then
  step 'Install (npm ci)' npm ci
else
  printf '\n==> Install skipped (--no-install)\n'
fi

step 'Typecheck' npm run typecheck
step 'Lint' npm run lint
step 'Unit and server tests' npm test
step 'Behaviour specs' npm run spec:validate
step 'Dependency scan' npm run scan
step 'Portable core' npm run portable
step 'Build' npm run build
step 'First download size' npm run size
step 'Site' npm run site:check
step 'Docs' npm run docs:check
step 'Node entry' npm run smoke:node

# A browser binary is part of the local CI surface too. Check it before spending a minute on
# servers that will fail to launch, and say exactly what to install.
missing_browser=0
for engine in chromium firefox webkit; do
  binary="$(node -e "const { $engine } = require('@playwright/test'); process.stdout.write($engine.executablePath())" 2>/dev/null || true)"
  if [ -z "$binary" ] || [ ! -x "$binary" ]; then
    printf 'Missing the %s browser binary%s\n' "$engine" "${binary:+ (expected $binary)}" >&2
    missing_browser=1
  fi
done
if [ "$missing_browser" -eq 1 ]; then
  printf '\nInstall the browser engines once, then rerun:\n' >&2
  printf '  npx playwright install --with-deps chromium firefox webkit\n' >&2
  exit 1
fi

printf '\n==> End-to-end (all projects)\n'
if ! npm run test:e2e; then
  printf '\nThe browser suite failed. If it could not launch a browser, install the engines once:\n' >&2
  printf '  npx playwright install --with-deps chromium firefox webkit\n' >&2
  exit 1
fi

if [ "$docker" -eq 1 ]; then
  printf '\n==> Docker image and restore drill\n'
  bash scripts/docker-smoke.sh
fi

printf '\nCI checks and the browser matrix passed.\n'
