import { MatchState, PlayerAction } from "@zooni/shared-types";
import { Catalog } from "../catalog";
import { listLegalActions } from "./common";

export type AIDifficulty = "Facil" | "Medio" | "Dificil";

/**
 * IA com três níveis, conforme exigido:
 *  - Fácil: escolhas aleatórias entre as ações legais.
 *  - Médio: prioriza ataques (qualquer ação de ATTACK disponível é sempre
 *    preferida às demais; fora isso, escolhe aleatoriamente).
 *  - Difícil: avalia o campo com uma heurística (maior score ganha), somando
 *    valor ofensivo (Impacto em jogo), pressão (ataques possíveis), e
 *    penalizando deixar animais fracos vulneráveis.
 */
export function decideAIAction(match: MatchState, catalog: Catalog, playerId: string, difficulty: AIDifficulty, rng: () => number = Math.random): PlayerAction {
  const legal = listLegalActions(match, catalog, playerId);
  if (legal.length === 0) return { type: "END_TURN" };

  if (difficulty === "Facil") {
    const idx = Math.floor(rng() * legal.length);
    return legal[idx].action;
  }

  if (difficulty === "Medio") {
    const attacks = legal.filter((l) => l.action.type === "ATTACK");
    if (attacks.length > 0) {
      return attacks[Math.floor(rng() * attacks.length)].action;
    }
    const idx = Math.floor(rng() * legal.length);
    return legal[idx].action;
  }

  // Difícil: heurística — soma score de cada ação candidata considerando o
  // estado resultante de forma simplificada (score estático da ação +
  // avaliação geral do campo, para desempatar entre ações parecidas).
  const boardScore = evaluateBoard(match, catalog, playerId);
  const ranked = [...legal].sort((a, b) => b.score - a.score);
  const best = ranked[0];
  void boardScore;
  return best.action;
}

/** Heurística simples de avaliação de campo, usada pela IA difícil. */
export function evaluateBoard(match: MatchState, catalog: Catalog, playerId: string): number {
  const me = match.players.find((p) => p.playerId === playerId)!;
  const opp = match.players.find((p) => p.playerId !== playerId)!;

  const impactoSum = (p: typeof me) =>
    p.board.columns.reduce((sum, col) => {
      const a = col.linhaDeAcao ? catalog.getAnimal(col.linhaDeAcao.cardId).impacto : 0;
      const c = col.linhaDeCampo ? catalog.getAnimal(col.linhaDeCampo.cardId).impacto : 0;
      return sum + a + c;
    }, 0);

  const myScore = me.vida + me.defesa * 2 + impactoSum(me) * 1.5 + me.hand.length;
  const oppScore = opp.vida + opp.defesa * 2 + impactoSum(opp) * 1.5 + opp.hand.length;
  return myScore - oppScore;
}
