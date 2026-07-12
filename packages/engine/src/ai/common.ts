import { MatchState, PlayerAction, PlayerState } from "@zooni/shared-types";
import { Catalog } from "../catalog";
import { computeEntryCost } from "../rules/entry";
import { getActiveModifiers } from "../rules/modifiers";

/** Seleciona automaticamente os animais de menor Impacto da Linha de Ação (e,
 * se faltarem, da Linha de Campo) do próprio jogador para cumprir o custo de
 * sacrifício — usado tanto pela IA quanto disponível para clientes que
 * queiram delegar a escolha ("sacrifica automaticamente os animais
 * escolhidos pelo jogador" — aqui a escolha automática é por menor Impacto). */
export function autoSelectSacrifices(player: PlayerState, catalog: Catalog, count: number): string[] | null {
  if (count === 0) return [];
  const acao = player.board.columns
    .map((c) => c.linhaDeAcao)
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => catalog.getAnimal(a.cardId).impacto - catalog.getAnimal(b.cardId).impacto);
  const campo = player.board.columns
    .map((c) => c.linhaDeCampo)
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => catalog.getAnimal(a.cardId).impacto - catalog.getAnimal(b.cardId).impacto);
  const pool = [...acao, ...campo].map((c) => c.instanceId);
  if (pool.length < count) return null;
  return pool.slice(0, count);
}

export interface LegalAction {
  action: PlayerAction;
  /** pontuação heurística simples usada pela IA média/difícil */
  score: number;
}

export function listLegalActions(match: MatchState, catalog: Catalog, playerId: string): LegalAction[] {
  const player = match.players.find((p) => p.playerId === playerId);
  if (!player || match.phase !== "Acoes" || player.paRemaining <= 0) return [];
  const opponent = match.players.find((p) => p.playerId !== playerId)!;
  const mods = getActiveModifiers(match, catalog);
  const actions: LegalAction[] = [];

  // Jogar animais da mão
  for (const handCard of player.hand) {
    const card = catalog.animais.get(handCard.cardId);
    if (!card) continue;
    const cost = computeEntryCost(card, mods);
    const sacrifices = autoSelectSacrifices(player, catalog, cost);
    if (sacrifices === null) continue;
    for (const line of ["LinhaDeCampo", "LinhaDeAcao"] as const) {
      const key = line === "LinhaDeCampo" ? "linhaDeCampo" : "linhaDeAcao";
      const freeCol = player.board.columns.findIndex((c) => c[key] === null);
      if (freeCol === -1) continue;
      actions.push({
        action: { type: "PLAY_ANIMAL", handInstanceId: handCard.instanceId, line, column: freeCol, sacrificeInstanceIds: sacrifices },
        score: card.impacto * 2 - cost,
      });
      break; // uma sugestão de linha por carta já é suficiente para a IA
    }
  }

  // Atacar
  player.board.columns.forEach((col, i) => {
    if (!col.linhaDeAcao || col.linhaDeAcao.tappedForAttackThisTurn) return;
    if (mods.restrictAttackersToEdges) {
      const isEdge = i === 0 || i === player.board.columns.length - 1;
      if (!isEdge) return; // Eclipse Solar: só as extremidades podem atacar
    }
    const card = catalog.getAnimal(col.linhaDeAcao.cardId);
    actions.push({ action: { type: "ATTACK", instanceId: col.linhaDeAcao.instanceId }, score: 10 + card.impacto * 3 });
  });

  // Mover animais (Campo -> Ação para poder atacar no próximo turno; Ação -> Campo para produzir/defender)
  if (!mods.movementBlocked) {
    for (const col of player.board.columns) {
      if (col.linhaDeCampo && !col.linhaDeAcao) {
        const card = catalog.getAnimal(col.linhaDeCampo.cardId);
        actions.push({ action: { type: "MOVE_ANIMAL", instanceId: col.linhaDeCampo.instanceId }, score: card.impacto });
      }
    }
  }

  // Recuperar Defesa
  if (!mods.defenseRecoveryBlocked && player.handRecursos.length >= 2 && player.defesa < 8) {
    actions.push({ action: { type: "RECOVER_DEFESA" }, score: 4 });
  }

  void opponent;
  return actions;
}
