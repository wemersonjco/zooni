import { AnimalCard, ConstructionCard, GlobalDeckCard } from "./cards";

export type Line = "LinhaDeCampo" | "LinhaDeAcao";

export const BOARD_COLUMNS = 5;
export const CONSTRUCTION_SLOTS = 2;
export const STARTING_VIDA = 20;
export const STARTING_DEFESA = 0;
export const MAX_DEFESA = 8;
export const STARTING_HAND_SIZE = 5;
export const PA_PER_TURN = 2;
export const DECK_PRINCIPAL_SIZE = 40;
export const DECK_RECURSOS_SIZE = 20;

/** Uma instância de carta em jogo (não confundir com a definição de carta no catálogo). */
export interface CardInstance {
  instanceId: string;
  cardId: string;
  /** Impacto efetivo depois de modificadores (Estação, habilidades, Ameaças). */
  currentImpacto?: number;
  attachedEffects: AttachedEffect[];
  /** para animais: se a habilidade foi anulada (ex.: Ameaça "Desmatamento" / "Silêncio da Natureza"). */
  abilitiesNullified?: boolean;
  tappedForAttackThisTurn?: boolean;
}

export interface AttachedEffect {
  sourceInstanceId: string;
  sourceCardId: string;
  effectType: string;
  effectValue: Record<string, unknown>;
  /** rodadas restantes; undefined = permanente enquanto a fonte estiver em jogo */
  roundsRemaining?: number;
}

export interface BoardColumn {
  linhaDeCampo: CardInstance | null;
  linhaDeAcao: CardInstance | null;
}

export interface PlayerBoard {
  columns: BoardColumn[]; // length BOARD_COLUMNS
  construcoes: (CardInstance | null)[]; // length CONSTRUCTION_SLOTS
}

export interface PlayerState {
  playerId: string;
  displayName: string;
  vida: number;
  defesa: number;
  board: PlayerBoard;
  hand: CardInstance[];
  deckPrincipal: string[]; // cardIds, topo = índice 0
  discardPrincipal: CardInstance[];
  deckRecursos: string[];
  handRecursos: CardInstance[];
  discardRecursos: CardInstance[];
  paRemaining: number;
  freeMovesUsedThisTurn: number;
  isAI: boolean;
  aiDifficulty?: "Facil" | "Medio" | "Dificil";
}

export type TurnPhase = "Global" | "Compra" | "Producao" | "Acoes" | "Encerramento";

export interface ActiveThreat {
  instanceId: string;
  cardId: string;
  roundsRemaining: number;
}

export interface GlobalState {
  deckGlobal: string[]; // cardIds
  discardGlobal: string[];
  activeSeasonCardId: string | null;
  activeThreats: ActiveThreat[];
  currentRound: number;
}

export type MatchStatus = "waiting" | "in_progress" | "finished";
export type MatchMode = "local" | "ai" | "ranked" | "private";

export interface MatchState {
  matchId: string;
  mode: MatchMode;
  status: MatchStatus;
  players: [PlayerState, PlayerState];
  activePlayerIndex: 0 | 1;
  phase: TurnPhase;
  turnNumber: number;
  global: GlobalState;
  winnerPlayerId: string | null;
  log: MatchLogEntry[];
  turnTimerSeconds?: number;
  turnStartedAt?: string;
}

export type MatchLogEntry = {
  id: string;
  timestamp: string;
  round: number;
  turnNumber: number;
  playerId: string | null;
  type:
    | "Compra"
    | "Ataque"
    | "Movimento"
    | "Sacrificio"
    | "MudancaEstacao"
    | "EventoGlobal"
    | "AmeacaGlobal"
    | "Dano"
    | "Cura"
    | "Invocacao"
    | "Construcao"
    | "Vitoria"
    | "Derrota"
    | "Sistema";
  message: string;
  data?: Record<string, unknown>;
};

export interface CardCatalogRef {
  animais: Record<string, AnimalCard>;
  construcoes: Record<string, ConstructionCard>;
  globalCards: Record<string, GlobalDeckCard>;
}
