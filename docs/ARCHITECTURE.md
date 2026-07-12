# ZOONI — Arquitetura

## Visão geral

ZOONI é um monorepo (npm workspaces) dividido em pacotes compartilhados e aplicações:

```
zooni/
├── packages/
│   ├── shared-types/   # Tipos TypeScript compartilhados (cartas, estado de partida, ações)
│   └── engine/         # Motor de regras puro (sem framework, sem I/O) — a fonte de verdade do jogo
├── apps/
│   ├── api/             # NestJS: REST + WebSocket (Socket.io) + Postgres (TypeORM)
│   └── web/              # Next.js + TypeScript + TailwindCSS
├── data/cards/           # Catálogo de cartas em JSON (fonte de verdade de conteúdo)
└── docs/                 # Este diretório
```

### Princípio central: o motor de regras é desacoplado de tudo

`packages/engine` não depende do NestJS, do Postgres ou do React. Ele recebe um
`Catalog` (carregado dos JSONs de `data/cards`) e um `MatchState` (dados puros,
serializáveis), e expõe uma única porta de entrada: `Match.applyAction(playerId, action)`.//
Isso cumpre literalmente o requisito "toda regra do jogo deve estar desacoplada
da interface" e "toda lógica deve ficar no backend": o front-end nunca decide o
resultado de uma jogada, apenas envia a *intenção* (`PlayerAction`) e renderiza
o `MatchState` devolvido.

Isso também é o que torna o motor **testável em isolamento** (25 testes
automatizados, `packages/engine/tests`) e **reutilizável** em qualquer host —
hoje ele roda dentro do `GameGateway` (WebSocket) da API, mas poderia rodar
igualmente dentro de um Worker, de um bot de Discord, ou de um teste de CI.

## Motor de efeitos orientado a componentes

Toda habilidade de carta (Animal) e todo efeito do Deck Global (Evento, Ameaça,
Estação) é descrito em JSON com os campos `effectType`, `effectTrigger`,
`effectTarget`, `effectValue`, `effectDuration` (ver `data/cards/*.json`).

Em vez de um `switch` gigante amarrado a IDs de carta, o motor mantém **tabelas
de dispatch indexadas por `effectType`**:

- `packages/engine/src/effects/animalEffects.ts` → habilidades de Animais
  (`OnPlay`, `OnTurnStart`, `OnDestroy`/`OnDiscard`).
- `packages/engine/src/effects/globalEffects.ts` → Eventos/Ameaças/Estações do
  Deck Global.
- `packages/engine/src/rules/modifiers.ts` → agrega os efeitos *passivos*
  atualmente ativos (Estação vigente + Ameaças em campo) num objeto simples,
  consultado pelas regras de entrada/combate/recursos.

Adicionar uma carta nova com um `effectType` já existente **não exige nenhuma
alteração de código** — só um novo registro em `data/cards/*.json`. Adicionar
um `effectType` inédito exige um novo handler (uma função pequena, isolada),
nunca uma alteração em código existente.

## Camadas do backend (NestJS)

| Módulo | Responsabilidade |
|---|---|
| `auth` | Registro/login, JWT, coleção inicial do jogador |
| `users` | Perfil |
| `cards` | Sincroniza `data/cards/*.json` → tabela `cards` (cache/índice) e expõe REST |
| `decks` | CRUD de decks + validação (40 cartas, limite de cópias) via `@zooni/engine` |
| `matches` | Cria partidas (delega ao `game`), histórico |
| `game` | `MatchSessionService` (mantém partidas ativas em memória + persiste snapshots) e `GameGateway` (Socket.io) |
| `collection` | Coleção de cartas do jogador |
| `rank` | Elo/ranking |
| `achievements` | Conquistas |

A tabela `cards` no Postgres é só um **índice/cache** para buscas e FKs — o
motor de regras nunca lê do banco; ele sempre lê `data/cards/*.json`
diretamente (ver `packages/engine/src/catalog.ts`). Isso significa que o
conteúdo do jogo pode ser versionado, revisado e expandido como qualquer outro
arquivo de código-fonte, sem depender de migrações de dados.

## Tempo real (Socket.io)

O `GameGateway` expõe o namespace `/game` com os eventos:

- `join { matchId }` → o cliente entra na "room" da partida e recebe o
  `MatchState` atual (usado tanto para o primeiro carregamento quanto para
  **reconexão automática** — o estado da partida vive em memória no servidor
  entre desconexões).
- `action { matchId, playerId, action }` → aplica uma `PlayerAction`; em caso
  de sucesso, o novo `MatchState` é retransmitido para todos os sockets da
  room.
- `state` (server → client) → snapshot completo do `MatchState`.
- `actionError` (server → client) → mensagem de erro de validação.

Um **cronômetro por turno** (90s, configurável) é armado a cada ação; se
estourar, o servidor força `END_TURN` automaticamente e retransmite o novo
estado — sem exigir nenhuma lógica adicional no cliente.

Partidas contra IA rodam inteiramente no servidor: após a jogada do humano, o
`MatchSessionService` chama `decideAIAction` do motor em loop até devolver o
turno ao humano, e transmite o estado resultante.

## Banco de dados

Ver `apps/api/src/migrations/1700000000000-InitialSchema.ts` para o DDL
completo. Tabelas: `users`, `cards`, `decks`, `deck_cards`, `matches`, `turns`,
`actions`, `player_collection`, `rank`, `achievements`, `user_achievements`.

`matches.state` guarda o `MatchSnapshot` serializado inteiro (ver
`packages/engine/src/serialize.ts`) a cada ação — isso é o que viabiliza
replay completo e recuperação de partidas após reinício do servidor.

## Escalabilidade / extensibilidade

- **Novas cartas / categorias**: editar/adicionar arquivos em `data/cards/`.
- **Novos efeitos**: adicionar um handler em `effects/animalEffects.ts` ou
  `effects/globalEffects.ts`, indexado pelo novo `effectType`.
- **Expansões**: um novo arquivo `data/cards/expansao-x.json` + registro em
  `packages/engine/src/catalog.ts` (`loadCardDatabase`).
- **Novos modos de jogo**: `MatchMode` em `packages/shared-types` já é uma
  união extensível (`local | ai | ranked | private`); a orquestração vive só
  em `MatchSessionService.createMatch`.

## Documento irmão

Ver `docs/RULES_NOTES.md` para todas as decisões de design tomadas diante de
ambiguidades entre o briefing original e o Livro Oficial de Regras encontrado
nos assets de carta — leitura obrigatória antes de alterar qualquer regra.
