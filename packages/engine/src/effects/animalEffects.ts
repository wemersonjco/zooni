import { CardAbility, CardInstance, PlayerState } from "@zooni/shared-types";
import { EffectContext, otherPlayer } from "./context";
import { logEvent } from "../log";
import { newId, shuffle, clamp } from "../util";
import { findFreeColumn } from "../zones";

/**
 * Handlers das habilidades de Animais, indexados por `effectType` — o mesmo
 * padrão de componentes usado em globalEffects.ts. Chamado pelo motor nos
 * gatilhos OnPlay / OnTurnStart / OnDiscard / OnMove (os gatilhos OnAttack
 * já são tratados dentro de rules/combat.ts, pois alteram o próprio cálculo
 * de dano).
 */
type AnimalEffectHandler = (ctx: EffectContext, owner: PlayerState, instance: CardInstance, ability: CardAbility) => void;

export const animalOnPlayHandlers: Record<string, AnimalEffectHandler> = {
  tutorCard: (ctx, owner, _instance, ability) => {
    const v = ability.effectValue as { cardType: string; count: number };
    const pool = owner.deckPrincipal.filter((id) =>
      v.cardType === "Construção" ? ctx.catalog.construcoes.has(id) : ctx.catalog.animais.has(id),
    );
    for (let i = 0; i < v.count && pool.length > 0; i++) {
      const cardId = pool.shift() as string;
      owner.deckPrincipal.splice(owner.deckPrincipal.indexOf(cardId), 1);
      owner.hand.push({ instanceId: newId("card"), cardId, attachedEffects: [] });
    }
    owner.deckPrincipal = shuffle(owner.deckPrincipal, ctx.rng);
    logEvent(ctx.match, "Sistema", `${owner.displayName} busca carta(s) no deck (habilidade).`, owner.playerId);
  },
  drawCard: (ctx, owner, _instance, ability) => {
    const v = ability.effectValue as { count: number };
    for (let i = 0; i < v.count; i++) {
      if (owner.deckPrincipal.length === 0) {
        if (owner.discardPrincipal.length === 0) break;
        owner.deckPrincipal = shuffle(owner.discardPrincipal.map((c) => c.cardId), ctx.rng);
        owner.discardPrincipal = [];
      }
      const cardId = owner.deckPrincipal.shift();
      if (!cardId) break;
      owner.hand.push({ instanceId: newId("card"), cardId, attachedEffects: [] });
    }
    logEvent(ctx.match, "Compra", `${owner.displayName} compra carta(s) (habilidade).`, owner.playerId);
  },
  scryTop: (ctx, owner, _instance, ability) => {
    const v = ability.effectValue as { count: number };
    // Simplificação determinística: mantém a ordem atual do topo (o "olhar e reorganizar"
    // é modelado como no-op estável; a API expõe as N cartas do topo para a UI permitir
    // reordenação manual antes de confirmar, sem exigir mudança na engine).
    void v;
    logEvent(ctx.match, "Sistema", `${owner.displayName} observa o topo do próprio deck (Ecossonar).`, owner.playerId);
  },
  statDebuff: (ctx, owner, instance, ability) => {
    const v = ability.effectValue as { stat: string; amount: number };
    const opponent = otherPlayer(ctx.match, owner);
    const target = pickAnyOpponentAnimal(opponent);
    if (target) {
      target.inst.attachedEffects.push({
        sourceInstanceId: instance.instanceId,
        sourceCardId: instance.cardId,
        effectType: "statDebuff",
        effectValue: v,
      });
      target.inst.currentImpacto = clamp(
        (target.inst.currentImpacto ?? ctx.catalog.getAnimal(target.inst.cardId).impacto) + v.amount,
        0,
        99,
      );
    }
  },
  healReserve: () => {
    /* tratado em OnTurnStart abaixo, pois depende de linha atual (Linha de Campo) */
  },
  conditionalStatBoost: () => {
    /* recalculado a cada OnTurnStart, ver applyOnTurnStartAbilities */
  },
  freeMovement: () => {
    /* consultado diretamente por rules/turn.ts ao mover (custo de PA = 0) */
  },
};

function pickAnyOpponentAnimal(opponent: PlayerState): { inst: CardInstance; column: number; line: "linhaDeCampo" | "linhaDeAcao" } | null {
  for (let i = 0; i < opponent.board.columns.length; i++) {
    const col = opponent.board.columns[i];
    if (col.linhaDeAcao) return { inst: col.linhaDeAcao, column: i, line: "linhaDeAcao" };
    if (col.linhaDeCampo) return { inst: col.linhaDeCampo, column: i, line: "linhaDeCampo" };
  }
  return null;
}

export function applyOnPlayAbilities(ctx: EffectContext, owner: PlayerState, instance: CardInstance): void {
  const card = ctx.catalog.getAnimal(instance.cardId);
  for (const ability of card.abilities) {
    if (ability.effectTrigger !== "OnPlay") continue;
    const handler = animalOnPlayHandlers[ability.effectType];
    if (handler) handler(ctx, owner, instance, ability);
  }
}

/** Chamado no início do turno do jogador dono das cartas (Fator Regenerativo, Lobo Solitário). */
export function applyOnTurnStartAbilities(ctx: EffectContext, owner: PlayerState): void {
  owner.board.columns.forEach((col) => {
    for (const inst of [col.linhaDeCampo, col.linhaDeAcao]) {
      if (!inst || inst.abilitiesNullified) continue;
      const card = ctx.catalog.getAnimal(inst.cardId);
      for (const ability of card.abilities) {
        if (ability.effectTrigger !== "OnTurnStart") continue;
        if (ability.effectType === "healReserve") {
          const v = ability.effectValue as { condition: string; amount: number; stat: string; max: number };
          const isInLinhaDeCampo = col.linhaDeCampo?.instanceId === inst.instanceId;
          if (v.condition === "selfInLinhaDeCampo" && isInLinhaDeCampo) {
            owner.vida = clamp(owner.vida + v.amount, 0, v.max);
            logEvent(ctx.match, "Cura", `${card.name} recupera ${v.amount} de Vida da Reserva (Fator Regenerativo).`, owner.playerId);
          }
        }
        if (ability.effectType === "conditionalStatBoost") {
          const v = ability.effectValue as { condition: string; stat: string; amount: number };
          if (v.condition === "aloneInLinhaDeAcao") {
            const countInAcao = owner.board.columns.filter((c) => c.linhaDeAcao !== null).length;
            const selfInAcao = col.linhaDeAcao?.instanceId === inst.instanceId;
            inst.currentImpacto = selfInAcao && countInAcao === 1 ? card.impacto + v.amount : card.impacto;
          }
        }
      }
    }
  });
}

/** Chamado quando um animal seria descartado — resolve Retorno ao Mar / Espinhos Defensivos. */
export function applyOnDiscardAbilities(
  ctx: EffectContext,
  owner: PlayerState,
  instance: CardInstance,
): { redirected: "hand" | null } {
  const card = ctx.catalog.getAnimal(instance.cardId);
  let redirected: "hand" | null = null;
  for (const ability of card.abilities) {
    if (ability.effectTrigger !== "OnDestroy" && ability.effectTrigger !== "OnDiscard") continue;
    if (ability.effectType === "replaceDiscardWithBounce") {
      redirected = "hand";
      owner.hand.push({ ...instance, attachedEffects: [] });
      logEvent(ctx.match, "Sistema", `${card.name} retorna à mão em vez de ser descartado (Retorno ao Mar).`, owner.playerId);
    }
    if (ability.effectType === "retaliateDiscard") {
      const v = ability.effectValue as { count: number };
      const opponent = otherPlayer(ctx.match, owner);
      for (let i = 0; i < v.count; i++) {
        const target = pickAnyOpponentAnimal(opponent);
        if (!target) break;
        opponent.board.columns[target.column][target.line] = null;
        opponent.discardPrincipal.push({ ...target.inst, attachedEffects: [] });
        logEvent(ctx.match, "Sistema", `Espinhos Defensivos: ${opponent.displayName} descarta 1 animal.`, owner.playerId);
      }
    }
  }
  if (!redirected) owner.discardPrincipal.push({ ...instance, attachedEffects: [] });
  return { redirected };
}
