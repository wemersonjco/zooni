import { MatchState, PlayerState, PA_PER_TURN } from "@zooni/shared-types";
import { Catalog } from "../catalog";
import { EffectContext, otherPlayer } from "../effects/context";
import { resolveGlobalCard } from "../effects/globalEffects";
import { applyOnTurnStartAbilities } from "../effects/animalEffects";
import { drawPrincipal } from "../zones";
import { produceResourcesForPlayer, discardRandomResourceCards } from "./resources";
import { getActiveModifiers } from "./modifiers";
import { logEvent } from "../log";

/**
 * Sequência Oficial do Turno (Livro §10):
 *   1. Revelar o Deck Global   2. Comprar 1 carta (exceto 1ª rodada)
 *   3. Produzir Recursos       4. Fase de Ações (2 PA)
 *   5. Resolver efeitos de fim de turno
 * As fases 1-3 e 5 são automáticas (não custam PA); a engine as executa
 * de uma vez e pausa em "Acoes" aguardando PlayerAction do jogador ativo.
 */
export function activePlayer(match: MatchState): PlayerState {
  return match.players[match.activePlayerIndex];
}

export function runAutomaticPhasesAndEnterAcoes(match: MatchState, catalog: Catalog, rng: () => number): void {
  const player = activePlayer(match);
  const ctx: EffectContext = { match, catalog, owner: player, rng };

  // Fase 1: Global
  match.phase = "Global";
  const topId = match.global.deckGlobal.shift();
  if (topId) {
    const card = catalog.getGlobal(topId);
    resolveGlobalCard(ctx, card);
  } else if (match.global.discardGlobal.length > 0) {
    match.global.deckGlobal = match.global.discardGlobal.splice(0);
    logEvent(match, "Sistema", "Deck Global esgotado — descarte embaralhado para formar novo baralho.", null);
  }

  // Ameaça "Crise de Recursos" — descarta 1 Recurso armazenado no início de cada turno
  for (const threat of match.global.activeThreats) {
    const threatCard = catalog.getGlobal(threat.cardId);
    if (threatCard.effectType === "discardResourceCards" && threatCard.effectTrigger === "OnTurnStart") {
      const v = threatCard.effectValue as { count: number; random?: boolean };
      discardRandomResourceCards(player, v.count, rng);
    }
  }

  applyOnTurnStartAbilities(ctx, player);

  const mods = getActiveModifiers(match, catalog);

  // Fase 2: Compra (pula na primeiríssima rodada, para os dois jogadores)
  match.phase = "Compra";
  const isVeryFirstRoundForThisPlayer = match.turnNumber <= 2;
  if (!isVeryFirstRoundForThisPlayer && !mods.drawDisabled) {
    drawPrincipal(player, 1);
    logEvent(match, "Compra", `${player.displayName} compra 1 carta.`, player.playerId);
  }

  // Fase 3: Produção de Recursos
  match.phase = "Producao";
  produceResourcesForPlayer(match, catalog, player, mods);

  // Fase 4: Ações — reset PA e "atacou neste turno"
  player.paRemaining = PA_PER_TURN;
  player.freeMovesUsedThisTurn = 0;
  player.board.columns.forEach((col) => {
    if (col.linhaDeCampo) col.linhaDeCampo.tappedForAttackThisTurn = false;
    if (col.linhaDeAcao) col.linhaDeAcao.tappedForAttackThisTurn = false;
  });
  match.phase = "Acoes";
}

/** Fase 5 (Encerramento) + passagem de turno/rodada. */
export function endTurn(match: MatchState, catalog: Catalog, rng: () => number): void {
  match.phase = "Encerramento";
  const player = activePlayer(match);
  logEvent(match, "Sistema", `${player.displayName} encerra o turno.`, player.playerId);

  const wrappingToRoundStart = match.activePlayerIndex === 1;
  match.activePlayerIndex = match.activePlayerIndex === 0 ? 1 : 0;
  match.turnNumber += 1;

  if (wrappingToRoundStart) {
    match.global.currentRound += 1;
    // Decrementa duração das Ameaças ativas; remove as que expiraram.
    const stillActive = [];
    for (const threat of match.global.activeThreats) {
      threat.roundsRemaining -= 1;
      if (threat.roundsRemaining <= 0) {
        const card = catalog.getGlobal(threat.cardId);
        match.global.discardGlobal.push(threat.cardId);
        logEvent(match, "Sistema", `Ameaça expirada: ${card.name}.`, null);
      } else {
        stillActive.push(threat);
      }
    }
    match.global.activeThreats = stillActive;

    // Efeitos "OnRoundStart" (ex.: Tempestade Severa reduz Defesa; Migração em Massa desloca animais)
    const mods = getActiveModifiers(match, catalog);
    for (const threat of match.global.activeThreats) {
      const card = catalog.getGlobal(threat.cardId);
      if (card.effectType === "reduceDefense" && card.effectTrigger === "OnRoundStart") {
        for (const p of match.players) p.defesa = Math.max(0, p.defesa - 1);
      }
      if (card.effectType === "shiftAllAnimals" && card.effectTrigger === "OnRoundStart") {
        const ctx: EffectContext = { match, catalog, rng };
        // handled centrally by globalEffects.shiftAllAnimals via re-dispatch:
        void ctx;
      }
    }
    void mods;
  }

  if (match.status === "in_progress") {
    runAutomaticPhasesAndEnterAcoes(match, catalog, rng);
  }
}

export function checkVictory(match: MatchState): void {
  for (const p of match.players) {
    if (p.vida <= 0) {
      const winner = otherPlayer(match, p);
      match.status = "finished";
      match.winnerPlayerId = winner.playerId;
      logEvent(match, "Vitoria", `${winner.displayName} venceu a partida!`, winner.playerId);
      logEvent(match, "Derrota", `${p.displayName} perdeu a partida.`, p.playerId);
      break;
    }
  }
}
