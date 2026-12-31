#!/usr/bin/env bash
# Updates the last release to a new image and puts a backup back, to see that nothing gets lost.
# Usage: check-update.sh <new image> [old image]
set -euo pipefail

new=$1
old=${2:-ghcr.io/hampter-0/devidian:latest}
export POSTGRES_PASSWORD=check-only
export AUTH_SECRET=check-only-secret-of-at-least-32-characters
export SETUP_TOKEN=check-only-code
export DEVIDIAN_PORT=3100
export APP_URL=http://127.0.0.1:$DEVIDIAN_PORT
cookies=$(mktemp)

compose() {
  docker compose -p devidian-update-check -f docker-compose.prod.yml "$@"
}

finish() {
  local code=$?
  if [ "$code" -ne 0 ]; then
    compose logs --tail 50 devidian
  fi
  compose down --volumes
  rm -f "$cookies"
  exit "$code"
}
trap finish EXIT

start() {
  DEVIDIAN_IMAGE=$1 compose up -d --no-build --wait --wait-timeout 120
}

call() {
  local method=$1 path=$2 body=${3:-}
  local options=(-fsS -X "$method" -b "$cookies" -c "$cookies" -H "Origin: $APP_URL")
  if [ -n "$body" ]; then
    options+=(-H "Content-Type: application/json" -d "$body")
  fi
  curl "${options[@]}" "$APP_URL$path"
}

expect_tasks() {
  local found
  found=$(call GET "/api/projects/HAM/tasks?filter=all" | jq -c '[.[] | [.title, .description]] | sort')
  if [ "$found" != "$1" ]; then
    echo "Expected $1 but found $found"
    exit 1
  fi
}

start "$old"
call POST /api/setup "{\"code\":\"$SETUP_TOKEN\",\"workspaceName\":\"Hampter\",\"name\":\"Jane Doe\",\"email\":\"jane@example.com\",\"password\":\"check-only-password\"}"
call POST /api/auth/sign-in/email '{"email":"jane@example.com","password":"check-only-password"}' > /dev/null
call POST /api/projects '{"name":"Hampter","key":"HAM","color":"#7c5cff"}' > /dev/null
for title in Feed Clean; do
  call POST /api/projects/HAM/tasks "{\"title\":\"$title\"}" > /dev/null
done
call PATCH /api/projects/HAM/tasks/1 '{"description":"Every **day**"}' > /dev/null
all='[["Clean",""],["Feed","Every **day**"]]'
expect_tasks "$all"

start "$new"
expect_tasks "$all"

call POST /api/backups > /dev/null
for _ in $(seq 30); do
  made=$(call GET /api/backups | jq -r 'select(.running == false) | .last.madeAt // empty')
  if [ -n "$made" ]; then
    break
  fi
  sleep 1
done
backup="devidian-$(echo "${made%%.*}" | tr : -)Z"
call DELETE /api/projects/HAM/tasks/1
expect_tasks '[["Clean",""]]'
compose stop devidian
DEVIDIAN_IMAGE=$new compose run --rm -T devidian node restore.js "$backup"
start "$new"
expect_tasks "$all"
echo "Nothing got lost"
