#!/usr/bin/env bash
# Instalação local do ZOONI (sem Docker) — requer Node 18+ e PostgreSQL 14+ já em execução.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Instalando dependências (workspaces npm)…"
npm install

echo "==> Compilando pacotes compartilhados…"
npm run build -w packages/shared-types
npm run build -w packages/engine

echo "==> Copiando arquivos de ambiente de exemplo (se ainda não existirem)…"
[ -f apps/api/.env ] || cp apps/api/.env.example apps/api/.env
[ -f apps/web/.env.local ] || cp apps/web/.env.example apps/web/.env.local

echo "==> Pronto. Configure apps/api/.env com as credenciais do seu Postgres e rode:"
echo "    npm run dev:api    # backend em http://localhost:3001"
echo "    npm run dev:web    # frontend em http://localhost:3000"
