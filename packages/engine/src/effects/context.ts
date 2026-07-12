import { MatchState, PlayerState } from "@zooni/shared-types";
import { Catalog } from "../catalog";

/** Contexto passado a todo handler de efeito — motor orientado a componentes. */
export interface EffectContext {
  match: MatchState;
  catalog: Catalog;
  /** jogador "dono" do card que originou o efeito (quando aplicável) */
  owner?: PlayerState;
  rng: () => number;
}

export function otherPlayer(match: MatchState, player: PlayerState): PlayerState {
  return match.players[0].playerId === player.playerId ? match.players[1] : match.players[0];
}

export function playerByIndex(match: MatchState, idx: 0 | 1): PlayerState {
  return match.players[idx];
}
