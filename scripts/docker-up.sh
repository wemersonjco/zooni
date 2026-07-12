#!/usr/bin/env bash
# Sobe a stack completa (Postgres + API + Web) via Docker Compose.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build
