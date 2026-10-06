#!/usr/bin/env bash
# One-command start: MySQL + Spring Boot API + customer store + owner portal (Docker required).
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || { cp .env.example .env; echo "Created .env from .env.example - edit secrets before going live."; }
docker compose up --build -d
echo "Waiting for the API to become healthy..."
for i in $(seq 1 60); do
  curl -fsS http://localhost:8080/api/health >/dev/null 2>&1 && break || sleep 3
done
echo
echo "  Customer store : http://localhost:3000"
echo "  Owner portal   : http://localhost:3001   (login: ADMIN_EMAIL / ADMIN_PASSWORD from .env)"
echo "  API health     : http://localhost:8080/api/health"
echo "  Stop           : docker compose down"
