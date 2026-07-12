#!/usr/bin/env bash
# Popula conquistas iniciais no banco (o catálogo de cartas é sincronizado
# automaticamente ao subir a API, a partir de data/cards/*.json).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run seed -w apps/api
