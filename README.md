# ZOONI — Trading Card Game

Jogo de cartas online sobre biodiversidade e conservação. Full-stack:
Next.js + TypeScript + TailwindCSS (front), NestJS + PostgreSQL + Socket.io
(back), motor de regras próprio orientado a componentes (`@zooni/engine`).

> **Antes de tudo, leia `docs/RULES_NOTES.md`.** As imagens de carta fornecidas
> continham um Livro Oficial de Regras que diverge em alguns pontos do
> briefing original em texto — todas as decisões tomadas diante dessas
> ambiguidades estão documentadas lá, como exigido.

## Estrutura

```
zooni/
├── packages/engine/         # Motor de regras (testado, 25 testes automatizados)
├── packages/shared-types/   # Tipos compartilhados entre front/back/engine
├── apps/api/                 # NestJS (REST + WebSocket + Postgres)
├── apps/web/                 # Next.js
├── data/cards/                # Catálogo de cartas em JSON (fonte de verdade)
├── docs/                      # Arquitetura, UML, fluxograma, API, regras
└── scripts/                   # install.sh, docker-up.sh, seed.sh
```

## Rodando localmente com Docker (recomendado)

Requer Docker e Docker Compose.

```bash
./scripts/docker-up.sh
# ou: docker compose up --build
```

Isso sobe Postgres (5432), API (3001) e Web (3000). Acesse
`http://localhost:3000`.

## Rodando localmente sem Docker

Requer Node.js ≥ 18 e um PostgreSQL ≥ 14 já em execução.

```bash
./scripts/install.sh
# edite apps/api/.env com as credenciais do seu Postgres

npm run dev:api    # http://localhost:3001
npm run dev:web    # http://localhost:3000  (em outro terminal)
```

Ao subir, a API sincroniza automaticamente o catálogo de `data/cards/*.json`
na tabela `cards`. Para popular as conquistas iniciais:

```bash
./scripts/seed.sh
```

## Testes

```bash
npm run test:engine
```

25 testes cobrindo: custo de sacrifício por Porte, resolução de combate
(Defesa → Vida), produção/gasto de Recursos, motor de efeitos do Deck Global,
sequência de turno/PA, e uma simulação de partida completa com IA até um
vencedor.

## O que está implementado nesta versão

- Motor de regras completo (turnos, PA, sacrifício, combate, Recursos,
  Deck Global com Eventos/Ameaças/Estações, log de partida, replay).
- IA em 3 níveis (Fácil/Médio/Difícil).
- Partidas locais (hot-seat) e contra IA, jogáveis de ponta a ponta.
- Autenticação, coleção, editor de deck (drag-and-drop, curva, filtros),
  histórico de partidas.
- Banco de dados completo (10 tabelas) com migração inicial.
- WebSocket com reconexão automática e cronômetro por turno.

## O que está preparado, mas simplificado (documentado como Fase 2)

- Lobby/matchmaking de partidas ranqueadas/privadas: a partida é criada e
  aguarda um segundo jogador; falta a UI de convite/fila.
- Cartas de Construção e Ação: o motor e o schema suportam essas categorias
  integralmente, mas nenhuma arte foi fornecida nos assets originais — ver
  `docs/RULES_NOTES.md` §5.
- Algumas escolhas estratégicas de cartas do Deck Global ("cada jogador
  escolhe X") são resolvidas automaticamente por heurística em vez de pausar
  a partida esperando input — ver comentário no topo de
  `packages/engine/src/effects/globalEffects.ts`.
