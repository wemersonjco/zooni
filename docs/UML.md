# ZOONI — Modelagem UML (classes principais)

## Motor de regras (`packages/engine`)

```mermaid
classDiagram
    class MatchState {
        +string matchId
        +MatchMode mode
        +MatchStatus status
        +PlayerState[2] players
        +number activePlayerIndex
        +TurnPhase phase
        +number turnNumber
        +GlobalState global
        +string winnerPlayerId
        +MatchLogEntry[] log
    }

    class PlayerState {
        +string playerId
        +number vida
        +number defesa
        +PlayerBoard board
        +CardInstance[] hand
        +string[] deckPrincipal
        +CardInstance[] discardPrincipal
        +string[] deckRecursos
        +CardInstance[] handRecursos
        +number paRemaining
        +boolean isAI
    }

    class PlayerBoard {
        +BoardColumn[5] columns
        +CardInstance?[2] construcoes
    }

    class BoardColumn {
        +CardInstance? linhaDeCampo
        +CardInstance? linhaDeAcao
    }

    class GlobalState {
        +string[] deckGlobal
        +string[] discardGlobal
        +string? activeSeasonCardId
        +ActiveThreat[] activeThreats
        +number currentRound
    }

    class Match {
        +MatchState state
        +Catalog catalog
        +applyAction(playerId, action) ActionResult
        +start() void
    }

    class Catalog {
        +Map animais
        +Map construcoes
        +Map globalCards
        +getAnimal(id) AnimalCard
        +getGlobal(id) GlobalDeckCard
    }

    MatchState "1" *-- "2" PlayerState
    PlayerState "1" *-- "1" PlayerBoard
    PlayerBoard "1" *-- "5" BoardColumn
    MatchState "1" *-- "1" GlobalState
    Match "1" --> "1" MatchState
    Match "1" --> "1" Catalog
```

## Cartas (`packages/shared-types/src/cards.ts`)

```mermaid
classDiagram
    class AnimalCard {
        +string id
        +string name
        +Porte porte
        +Classe classe
        +number impacto
        +number cost
        +CardAbility[] abilities
    }
    class CardAbility {
        +string name
        +string effectType
        +EffectTrigger effectTrigger
        +string effectTarget
        +object effectValue
        +EffectDuration effectDuration
    }
    class GlobalDeckCard {
        +string id
        +string name
        +string effectType
        +object effectValue
    }
    class ThreatGlobalCard {
        +number durationRounds
    }
    class SeasonCard
    class EventGlobalCard

    AnimalCard "1" *-- "many" CardAbility
    GlobalDeckCard <|-- ThreatGlobalCard
    GlobalDeckCard <|-- SeasonCard
    GlobalDeckCard <|-- EventGlobalCard
```

## Banco de dados (`apps/api`)

```mermaid
erDiagram
    USERS ||--o{ DECKS : possui
    USERS ||--o{ PLAYER_COLLECTION : possui
    USERS ||--o{ RANK : possui
    DECKS ||--o{ DECK_CARDS : contem
    MATCHES ||--o{ TURNS : possui
    TURNS ||--o{ ACTIONS : possui
    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : desbloqueada_por
    USERS ||--o{ USER_ACHIEVEMENTS : desbloqueia

    USERS {
        uuid id PK
        string email
        string username
        string passwordHash
    }
    CARDS {
        string id PK
        string name
        string type
        jsonb data
    }
    DECKS {
        uuid id PK
        uuid ownerId FK
        string name
        boolean isValid
    }
    DECK_CARDS {
        uuid id PK
        uuid deckId FK
        string cardId
        int quantity
    }
    MATCHES {
        uuid id PK
        string mode
        string status
        uuid player1Id
        uuid player2Id
        jsonb state
    }
    TURNS {
        uuid id PK
        uuid matchId FK
        int turnNumber
    }
    ACTIONS {
        uuid id PK
        uuid turnId FK
        string type
        jsonb payload
    }
    PLAYER_COLLECTION {
        uuid id PK
        uuid ownerId FK
        string cardId
        int quantity
    }
    RANK {
        uuid id PK
        uuid playerId FK
        int elo
        int wins
        int losses
    }
    ACHIEVEMENTS {
        string id PK
        string name
    }
    USER_ACHIEVEMENTS {
        uuid id PK
        uuid userId FK
        string achievementId FK
    }
```
