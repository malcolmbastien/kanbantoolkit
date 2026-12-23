#!/usr/bin/env bash
#
# The image, run for real — the part of CI a local checkout can reproduce without touching the
# operator's deployment. It uses its own container name, port and volume, and removes all three.
#
#   bash scripts/docker-smoke.sh
#
# Proves: the image builds; the app answers and signs in; a backup downloads and stages a restore
# without touching the live database; the same volume survives a container replacement; and a
# staged restore applies on the next boot with the previous database kept beside it.
set -euo pipefail
cd "$(dirname "$0")/.."

port="${DOCKER_SMOKE_PORT:-8799}"
suffix="$$-$(date +%s)"
container="kanbantoolkit-smoke-$suffix"
volume="kanbantoolkit-smoke-$suffix"
image="kanbantoolkit:smoke"
jar="$(mktemp)"
backup="$(mktemp)"
data="$(mktemp -d)"

cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
  rm -f "$jar" "$backup"
  rm -rf "$data"
}
trap cleanup EXIT

wait_for_health() {
  for _ in $(seq 1 60); do
    if curl -sf "http://127.0.0.1:$port/api/health" >/dev/null; then return 0; fi
    sleep 1
  done
  echo "the instance did not answer on port $port" >&2
  docker logs "$container" >&2 || true
  return 1
}

start() {
  local extra=()
  if [ -n "${1:-}" ]; then extra=(-e "$1"); fi
  docker run -d --name "$container" \
    -p "127.0.0.1:$port:8787" \
    -v "$volume:/data" \
    --read-only --tmpfs /tmp \
    --cap-drop=ALL --security-opt no-new-privileges:true \
    -e NODE_ENV=development \
    -e AUTH_DEV=1 \
    -e ERROR_SALT=ci \
    -e WORKSPACE_NAME="CI Atlas" \
    "${extra[@]}" \
    "$image" >/dev/null
  wait_for_health
}

echo "==> Build the image"
docker build -t "$image" .

echo "==> First boot"
docker volume create "$volume" >/dev/null
start

echo "==> Sign in and read the workspace"
curl -s -c "$jar" -X POST "http://127.0.0.1:$port/api/auth/dev" \
  -H 'content-type: application/json' -d '{"email":"ada@example.com"}' >/dev/null
curl -s -b "$jar" "http://127.0.0.1:$port/api/admin/workspace" | grep -q '"name":"CI Atlas"'

echo "==> Take a backup, download it, and stage a restore"
name=$(curl -s -b "$jar" -X POST "http://127.0.0.1:$port/api/admin/backups" \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.parse(s).name))")
test -n "$name"
curl -s -b "$jar" "http://127.0.0.1:$port/api/admin/backups/$name" -o "$backup"
test -s "$backup"
curl -s -b "$jar" -X POST --data-binary "@$backup" \
  -H 'content-type: application/octet-stream' \
  "http://127.0.0.1:$port/api/admin/backups/restore" | grep -q '"staged":true'
# Staged is not applied: the live database still answers with the session that made the copy.
curl -s -b "$jar" "http://127.0.0.1:$port/api/auth/session" | grep -q 'ada@example.com'

echo "==> Replace the container with the same volume"
docker rm -f "$container" >/dev/null
start "RESTORE_CONFIRM=yes"
curl -s -b "$jar" "http://127.0.0.1:$port/api/auth/session" | grep -q 'ada@example.com'
docker exec "$container" sh -c 'ls /data/pre-restore-*.db >/dev/null'
curl -s "http://127.0.0.1:$port/api/health" | grep -q '"ok":true'

echo "Docker smoke passed."
