import { BOARD_COLUMNS, CONSTRUCTION_SLOTS, MatchMode, MatchState, PlayerState, STARTING_DEFESA, STARTING_VIDA } from "@zooni/shared-types";
import { Catalog } from "./catalog";
import { shuffle } from "./util";
import { drawPrincipal } from "./zones";
import { logEvent } from "./log";

export interface NewPlayerConfig {
  playerId: string;
  displayName: string;
  isAI?: boolean;
  aiDifficulty?: "Facil" | "Medio" | "Dificil";
  /** IDs de cartas (Animal/Construção) que compõem o Deck Principal de 40 cartas. */
  deckPrincipalIds: string[];
}

function emptyBoard(): PlayerState["board"] {
  return {
    columns: Array.from({ length: BOARD_COLUMNS }, () => ({ linhaDeCampo: null, linhaDeAcao: null })),
    construcoes: Array.from({ length: CONSTRUCTION_SLOTS }, () => null),
  };
}

function buildPlayerState(cfg: NewPlayerConfig, catalog: Catalog, rng: () => number): PlayerState {
  const deckPrincipal = shuffle(cfg.deckPrincipalIds, rng);
  const deckRecursos = shuffle(catalog.allResourceIds(), rng);
  const player: PlayerState = {
    playerId: cfg.playerId,
    displayName: cfg.displayName,
    vida: STARTING_VIDA,
    defesa: STARTING_DEFESA,
    board: emptyBoard(),
    hand: [],
    deckPrincipal,
    discardPrincipal: [],
    deckRecursos,
    handRecursos: [],
    discardRecursos: [],
    paRemaining: 2,
    freeMovesUsedThisTurn: 0,
    isAI: !!cfg.isAI,
    aiDifficulty: cfg.aiDifficulty,
  };
  drawPrincipal(player, 5); // Livro §4: cada jogador inicia com 5 cartas na mão
  return player;
}

export function createMatch(
  matchId: string,
  mode: MatchMode,
  p1: NewPlayerConfig,
  p2: NewPlayerConfig,
  catalog: Catalog,
  rng: () => number = Math.random,
): MatchState {
  const player1 = buildPlayerState(p1, catalog, rng);
  const player2 = buildPlayerState(p2, catalog, rng);

  const match: MatchState = {
    matchId,
    mode,
    status: "in_progress",
    players: [player1, player2],
    activePlayerIndex: 0,
    phase: "Global",
    turnNumber: 1,
    global: {
      deckGlobal: shuffle(catalog.allGlobalDeckIds(), rng),
      discardGlobal: [],
      activeSeasonCardId: null,
      activeThreats: [],
      currentRound: 1,
    },
    winnerPlayerId: null,
    log: [],
  };

  logEvent(match, "Sistema", `Partida iniciada: ${player1.displayName} vs ${player2.displayName}.`, null);
  return match;
}
