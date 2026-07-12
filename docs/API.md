# ZOONI — Documentação da API

Base URL (local): `http://localhost:3001/api`
WebSocket: `ws://localhost:3001/game` (Socket.io, namespace `/game`)

Autenticação: Bearer JWT (`Authorization: Bearer <token>`), obtido em
`POST /auth/login` ou `/auth/register`.

## REST

### Auth
| Método | Rota | Body | Descrição |
|---|---|---|---|
| POST | `/auth/register` | `{ email, username, password }` | Cria conta, coleção inicial e retorna JWT |
| POST | `/auth/login` | `{ email, password }` | Retorna JWT |

### Usuário
| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/users/me` | ✅ | Perfil do usuário autenticado |

### Cartas
| Método | Rota | Descrição |
|---|---|---|
| GET | `/cards` | Lista todo o catálogo |
| GET | `/cards?type=Animal` | Filtra por tipo (`Animal`, `Construcao`, `Acao`, `Recurso`, `EventoGlobal`, `AmeacaGlobal`, `EstacaoDoAno`) |

### Coleção
| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/collection` | ✅ | Cartas possuídas pelo usuário |

### Decks
| Método | Rota | Auth | Body | Descrição |
|---|---|---|---|---|
| GET | `/decks` | ✅ | — | Lista os decks do usuário |
| GET | `/decks/:id` | ✅ | — | Detalhe de um deck |
| POST | `/decks` | ✅ | `{ name, cardIds[] }` | Cria deck (valida 40 cartas via `@zooni/engine`) |
| PUT | `/decks/:id` | ✅ | `{ name, cardIds[] }` | Atualiza deck |
| DELETE | `/decks/:id` | ✅ | — | Remove deck |

### Partidas
| Método | Rota | Auth | Body | Descrição |
|---|---|---|---|---|
| POST | `/matches` | ✅ | `{ mode, deckId, aiDifficulty? }` | Cria e inicia uma partida, retorna `MatchState` |
| GET | `/matches` | ✅ | — | Histórico do usuário |
| GET | `/matches/:id` | ✅ | — | Detalhe/estado persistido de uma partida (para replay) |

`mode` ∈ `local | ai | ranked | private`. Para `local`, o mesmo usuário
controla os dois lados (hot-seat). Para `ranked`/`private`, a partida é
criada aguardando um segundo jogador (lobby completo é Fase 2, ver
`docs/RULES_NOTES.md`).

### Ranking / Conquistas
| Método | Rota | Descrição |
|---|---|---|
| GET | `/rank/leaderboard` | Top 100 por Elo |
| GET | `/achievements` | Catálogo de conquistas |
| GET | `/achievements/mine` (auth) | Conquistas desbloqueadas pelo usuário |

## WebSocket (`/game`)

| Evento (cliente → servidor) | Payload | Descrição |
|---|---|---|
| `join` | `{ matchId }` | Entra na room da partida, recebe `state` |
| `action` | `{ matchId, playerId, action: PlayerAction }` | Envia uma ação de jogo |

| Evento (servidor → cliente) | Payload | Descrição |
|---|---|---|
| `state` | `MatchState` | Estado completo da partida (renderizado 1:1 pelo front-end) |
| `actionError` | `{ error: string }` | Ação rejeitada pelo motor (com o motivo) |

### `PlayerAction` (ver `packages/shared-types/src/actions.ts`)

```ts
type PlayerAction =
  | { type: "PLAY_ANIMAL"; handInstanceId; line; column; sacrificeInstanceIds: string[] }
  | { type: "PLAY_CONSTRUCTION"; handInstanceId; slot }
  | { type: "MOVE_ANIMAL"; instanceId }
  | { type: "ATTACK"; instanceId }
  | { type: "RECOVER_DEFESA" }
  | { type: "END_TURN" }
  | { type: "CONCEDE" };
```

Todas as ações são validadas e resolvidas inteiramente no servidor
(`@zooni/engine`); o cliente nunca calcula dano, custo ou legalidade — ele
apenas envia a intenção e re-renderiza o `MatchState` recebido de volta.
