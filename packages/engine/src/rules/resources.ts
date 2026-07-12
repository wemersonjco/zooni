import { MatchState, PlayerState } from "@zooni/shared-types";
import { Catalog } from "../catalog";
import { newId, shuffle } from "../util";
import { logEvent } from "../log";
import { ActiveModifiers } from "./modifiers";
import { clamp } from "../util";
import { MAX_DEFESA_VALUE, RECURSOS_POR_PONTO_DE_DEFESA } from "./combat";

/**
 * Sistema de Recursos — ver docs/RULES_NOTES.md seção 6 para a justificativa
 * da inferência: "produzir 1 Recurso" = comprar 1 carta do Deck de Recursos
 * (baralho próprio de 20 cartas) para a mão de Recursos do jogador.
 */
export function drawResourceCard(player: PlayerState, count = 1): number {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (player.deckRecursos.length === 0) {
      if (player.discardRecursos.length === 0) break;
      player.deckRecursos = shuffle(player.discardRecursos.map((c) => c.cardId));
      player.discardRecursos = [];
    }
    const cardId = player.deckRecursos.shift();
    if (!cardId) break;
    player.handRecursos.push({ instanceId: newId("res"), cardId, attachedEffects: [] });
    drawn++;
  }
  return drawn;
}

/** Etapa 3 da Sequência Oficial do Turno: Produzir Recursos (automático, não consome PA). */
export function produceResourcesForPlayer(match: MatchState, catalog: Catalog, player: PlayerState, mods: ActiveModifiers): void {
  if (mods.resourceProductionDisabled) {
    logEvent(match, "Sistema", `Produção de Recursos de ${player.displayName} está desativada (Ameaça ativa).`, player.playerId);
    return;
  }
  let producers = 0;
  for (const col of player.board.columns) {
    for (const inst of [col.linhaDeCampo, col.linhaDeAcao]) {
      if (!inst) continue;
      const card = catalog.animais.get(inst.cardId);
      if (card && (card.porte === "Pequeno" || card.porte === "Médio")) producers++;
    }
  }
  const perProducer = 1 + mods.resourceProductionBonus;
  const total = producers * perProducer;
  if (total > 0) {
    const drawn = drawResourceCard(player, total);
    logEvent(match, "Sistema", `${player.displayName} produziu ${drawn} Recurso(s) (${producers} animal(is) geradores).`, player.playerId);
  }
}

/** Livro §9: 2 Recursos -> recupera 1 ponto de Defesa. Custa 1 PA (cobrado pelo chamador). */
export function recoverDefesa(player: PlayerState, mods: ActiveModifiers): { success: boolean; error?: string } {
  if (mods.defenseRecoveryBlocked) return { success: false, error: "Recuperação de Defesa bloqueada por uma Ameaça ativa." };
  if (player.handRecursos.length < RECURSOS_POR_PONTO_DE_DEFESA) {
    return { success: false, error: `É necessário ${RECURSOS_POR_PONTO_DE_DEFESA} cartas de Recurso na mão.` };
  }
  if (player.defesa >= MAX_DEFESA_VALUE) {
    return { success: false, error: "Defesa já está no máximo." };
  }
  for (let i = 0; i < RECURSOS_POR_PONTO_DE_DEFESA; i++) {
    const res = player.handRecursos.shift();
    if (res) player.discardRecursos.push(res);
  }
  player.defesa = clamp(player.defesa + 1, 0, MAX_DEFESA_VALUE);
  return { success: true };
}

export function discardRandomResourceCards(player: PlayerState, count: number, rng: () => number = Math.random): number {
  let discarded = 0;
  for (let i = 0; i < count; i++) {
    if (player.handRecursos.length === 0) break;
    const idx = Math.floor(rng() * player.handRecursos.length);
    const [card] = player.handRecursos.splice(idx, 1);
    player.discardRecursos.push(card);
    discarded++;
  }
  return discarded;
}
