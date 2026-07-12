# ZOONI — Fluxograma da Partida

## Sequência oficial do turno (Livro Oficial §10, ver docs/RULES_NOTES.md)

```mermaid
flowchart TD
    A([Início do turno do jogador ativo]) --> B[1. Global: revela o topo do Deck Global]
    B --> C{Tipo da carta revelada}
    C -->|Evento Global| D[Resolve efeito imediato e descarta]
    C -->|Ameaça Global| E[Entra em campo com contador de rodadas]
    C -->|Estação do Ano| F[Substitui a Estação vigente; nunca é descartada]
    D --> G[2. Compra: compra 1 carta do Deck Principal]
    E --> G
    F --> G
    G -->|1ª rodada da partida| G2[Compra é pulada]
    G --> H[3. Produção: animais Pequeno/Médio produzem 1 Recurso cada]
    H --> I[4. Fase de Ações — 2 PA disponíveis]
    I --> J{Jogador escolhe ação}
    J -->|Colocar Animal 1 PA| K[Sacrifica conforme Porte, entra em campo, dispara OnPlay]
    J -->|Mover Animal 1 PA| L[Troca Linha de Campo ⇄ Linha de Ação, mesma coluna]
    J -->|Atacar 1 PA| M[Dano à Defesa da Reserva adversária; se Defesa=0, dano à Vida]
    J -->|Recuperar Defesa 1 PA| N[Gasta 2 Recursos → +1 Defesa, máx. 8]
    J -->|Colocar Construção 1 PA| O[Entra em campo, disponível para uso]
    K --> P{PA restante > 0?}
    L --> P
    M --> P
    N --> P
    O --> P
    P -->|Sim| J
    P -->|Não / jogador encerra| Q[5. Encerramento: resolve efeitos de fim de turno]
    Q --> R{Vida da Reserva de algum jogador chegou a 0?}
    R -->|Sim| S([Fim de partida — vitória do adversário])
    R -->|Não| T[Passa o turno ao outro jogador]
    T --> A
```

## Ciclo de vida de uma Ameaça Global

```mermaid
flowchart LR
    Reveal[Revelada no Deck Global] --> Active[Entra em campo com N rodadas]
    Active --> Decrement[A cada fim de rodada: N = N - 1]
    Decrement --> Check{N <= 0?}
    Check -->|Não| Active
    Check -->|Sim| Discard[Descartada / efeito cessa]
```

## Fluxo de uma partida contra IA (arquitetura cliente-servidor)

```mermaid
sequenceDiagram
    participant W as Web (Next.js)
    participant G as GameGateway (Socket.io)
    participant S as MatchSessionService
    participant E as Match (engine)

    W->>G: join { matchId }
    G->>S: get/loadFromDb(matchId)
    S-->>G: MatchState
    G-->>W: state

    W->>G: action { PLAY_ANIMAL/ATTACK/... }
    G->>S: applyAction(matchId, playerId, action)
    S->>E: match.applyAction(playerId, action)
    E-->>S: ActionResult + novo MatchState
    S->>S: persist snapshot no Postgres
    alt vez da IA
        S->>E: decideAIAction() + applyAction() em loop
    end
    S-->>G: MatchState atualizado
    G-->>W: state (broadcast para a room)
```
