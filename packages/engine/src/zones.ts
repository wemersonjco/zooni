import { CardInstance, PlayerState } from "@zooni/shared-types";
import { newId, shuffle } from "./util";

/** Compra `count` cartas do Deck Principal para a mão. Retorna quantas foram de fato compradas. */
export function drawPrincipal(player: PlayerState, count = 1): CardInstance[] {
  const drawn: CardInstance[] = [];
  for (let i = 0; i < count; i++) {
    if (player.deckPrincipal.length === 0) {
      if (player.discardPrincipal.length === 0) break;
      player.deckPrincipal = shuffle(player.discardPrincipal.map((c) => c.cardId));
      player.discardPrincipal = [];
    }
    const cardId = player.deckPrincipal.shift();
    if (!cardId) break;
    const inst: CardInstance = { instanceId: newId("card"), cardId, attachedEffects: [] };
    player.hand.push(inst);
    drawn.push(inst);
  }
  return drawn;
}

export function shuffleDeckPrincipal(player: PlayerState, rng: () => number = Math.random): void {
  player.deckPrincipal = shuffle(player.deckPrincipal, rng);
}

export function discardFromBoardInstance(player: PlayerState, inst: CardInstance): void {
  player.discardPrincipal.push({ ...inst, attachedEffects: [] });
}

export function moveHandCardToDeckAndShuffle(player: PlayerState, rng: () => number = Math.random): void {
  const ids = player.hand.map((c) => c.cardId);
  player.deckPrincipal.push(...ids);
  player.hand = [];
  shuffleDeckPrincipal(player, rng);
}

export function clearBoardLine(player: PlayerState, line: "linhaDeCampo" | "linhaDeAcao"): CardInstance[] {
  const removed: CardInstance[] = [];
  for (const col of player.board.columns) {
    if (col[line]) {
      removed.push(col[line] as CardInstance);
      col[line] = null;
    }
  }
  return removed;
}

export function clearAllAnimals(player: PlayerState): CardInstance[] {
  return [...clearBoardLine(player, "linhaDeCampo"), ...clearBoardLine(player, "linhaDeAcao")];
}

export function countAnimalsInLine(player: PlayerState, line: "linhaDeCampo" | "linhaDeAcao"): number {
  return player.board.columns.filter((c) => c[line] !== null).length;
}

export function findFreeColumn(player: PlayerState, line: "linhaDeCampo" | "linhaDeAcao"): number {
  return player.board.columns.findIndex((c) => c[line] === null);
}
