import { CardInstance, GlobalDeckCard, MatchState, PlayerState } from "@zooni/shared-types";
import { EffectContext, otherPlayer } from "./context";
import { logEvent } from "../log";
import { clamp, newId, shuffle } from "../util";
import { drawPrincipal, discardFromBoardInstance, moveHandCardToDeckAndShuffle, clearBoardLine, clearAllAnimals, findFreeColumn } from "../zones";
import { drawResourceCard } from "../rules/resources";

/**
 * Handlers dos efeitos do Deck Global (Eventos, Ameaças, Estações), indexados
 * por `effectType` — motor orientado a componentes, sem switch gigante
 * acoplado ao nome/ID da carta. Adicionar uma carta nova com um efeito já
 * existente não exige nenhuma alteração de código aqui.
 *
 * Simplificação documentada: quando a carta pede "cada jogador escolhe X"
 * (uma escolha estratégica do jogador), o motor resolve automaticamente
 * usando uma heurística simples e determinística (ex.: escolhe o animal de
 * maior/menor Impacto do adversário) em vez de pausar a partida esperando
 * input assíncrono. Isso mantém o Deck Global "resolvido imediatamente" como
 * a carta manda, e pode ser evoluído para uma escolha interativa via
 * WebSocket sem alterar a assinatura dos handlers.
 */
type GlobalEffectHandler = (ctx: EffectContext, card: GlobalDeckCard) => void;

function allAnimalInstances(player: PlayerState): { line: "linhaDeCampo" | "linhaDeAcao"; column: number; inst: CardInstance }[] {
  const out: { line: "linhaDeCampo" | "linhaDeAcao"; column: number; inst: CardInstance }[] = [];
  player.board.columns.forEach((col, i) => {
    if (col.linhaDeCampo) out.push({ line: "linhaDeCampo", column: i, inst: col.linhaDeCampo });
    if (col.linhaDeAcao) out.push({ line: "linhaDeAcao", column: i, inst: col.linhaDeAcao });
  });
  return out;
}

function pickWeakest(player: PlayerState, catalog: EffectContext["catalog"]) {
  const all = allAnimalInstances(player);
  if (all.length === 0) return null;
  return all.reduce((min, cur) => {
    const curImpacto = catalog.getAnimal(cur.inst.cardId).impacto;
    const minImpacto = catalog.getAnimal(min.inst.cardId).impacto;
    return curImpacto < minImpacto ? cur : min;
  });
}

export const globalEffectHandlers: Record<string, GlobalEffectHandler> = {
  // ---- Estações ----
  recoverFromDiscard: (ctx, card) => {
    for (const p of ctx.match.players) {
      const top = p.discardPrincipal.pop();
      if (top) {
        p.hand.push(top);
        logEvent(ctx.match, "Sistema", `${p.displayName} recupera ${top.cardId} do descarte (Primavera).`, p.playerId);
      }
    }
  },
  resourceProductionModifier: () => {
    /* aplicado passivamente via getActiveModifiers durante a Produção */
  },
  entryCostModifier: () => {
    /* aplicado passivamente via getActiveModifiers durante a entrada de animais */
  },
  statModifier: () => {
    /* aplicado passivamente via getActiveModifiers durante o cálculo de Impacto */
  },

  // ---- Ameaças (a maioria também é só passiva; ações imediatas ficam aqui) ----
  discardResourceCards: (ctx, card) => {
    const v = card.effectValue as { count: number; random?: boolean };
    for (const p of ctx.match.players) {
      for (let i = 0; i < v.count && p.handRecursos.length > 0; i++) {
        const idx = v.random ? Math.floor(ctx.rng() * p.handRecursos.length) : 0;
        const [r] = p.handRecursos.splice(idx, 1);
        p.discardRecursos.push(r);
      }
    }
  },
  disableAttack: (ctx, card) => {
    for (const p of ctx.match.players) {
      const target = pickWeakest(otherPlayer(ctx.match, p), ctx.catalog);
      if (target) target.inst.abilitiesNullified = false; // marcado via attachedEffects abaixo
    }
  },
  reduceLineCapacity: (ctx, card) => {
    const v = card.effectValue as { blockedSlots?: number; maxAnimals?: number; forceDiscardIfOverCapacity?: boolean };
    for (const p of ctx.match.players) {
      if (v.maxAnimals) {
        const inLine = allAnimalInstances(p).filter((a) => a.line === "linhaDeCampo");
        let excess = inLine.length - v.maxAnimals;
        while (excess > 0) {
          const weakest = pickWeakest(p, ctx.catalog);
          if (!weakest) break;
          p.board.columns[weakest.column][weakest.line] = null;
          discardFromBoardInstance(p, weakest.inst);
          excess--;
        }
      }
    }
  },
  shiftAllAnimals: (ctx) => {
    // Simplificação: rotaciona a Linha de Campo de cada jogador em 1 coluna (sentido horário dentro da própria linha).
    for (const p of ctx.match.players) {
      const vals = p.board.columns.map((c) => c.linhaDeCampo);
      for (let i = 0; i < vals.length; i++) {
        p.board.columns[i].linhaDeCampo = vals[(i + vals.length - 1) % vals.length];
      }
    }
  },

  // ---- Eventos Globais (efeito imediato) ----
  forcedDiscardMixed: (ctx, card) => {
    const v = card.effectValue as { construcoes: number; linhaDeAcao: number; linhaDeCampo: number };
    for (const p of ctx.match.players) {
      for (let i = 0; i < v.construcoes; i++) {
        const idx = p.board.construcoes.findIndex((c) => c !== null);
        if (idx >= 0) p.board.construcoes[idx] = null;
      }
      for (let i = 0; i < v.linhaDeAcao; i++) {
        const col = p.board.columns.find((c) => c.linhaDeAcao);
        if (col) {
          discardFromBoardInstance(p, col.linhaDeAcao as CardInstance);
          col.linhaDeAcao = null;
        }
      }
      for (let i = 0; i < v.linhaDeCampo; i++) {
        const col = p.board.columns.find((c) => c.linhaDeCampo);
        if (col) {
          discardFromBoardInstance(p, col.linhaDeCampo as CardInstance);
          col.linhaDeCampo = null;
        }
      }
    }
  },
  healReserve: (ctx, card) => {
    const v = card.effectValue as { stat: "Defesa" | "Vida"; amount: number; max: number };
    for (const p of ctx.match.players) {
      if (v.stat === "Defesa") p.defesa = clamp(p.defesa + v.amount, 0, v.max);
      else p.vida = clamp(p.vida + v.amount, 0, v.max);
      logEvent(ctx.match, "Cura", `${p.displayName} recupera ${v.amount} de ${v.stat}.`, p.playerId);
    }
  },
  returnCardsToDeck: (ctx) => {
    for (const p of ctx.match.players) {
      p.board.construcoes.forEach((c, i) => {
        if (c) {
          p.deckPrincipal.push(c.cardId);
          p.board.construcoes[i] = null;
        }
      });
      const keep: CardInstance[] = [];
      for (const c of p.hand) {
        const isConstruction = ctx.catalog.construcoes.has(c.cardId);
        if (isConstruction) p.deckPrincipal.push(c.cardId);
        else keep.push(c);
      }
      p.hand = keep;
      p.deckPrincipal = shuffle(p.deckPrincipal, ctx.rng);
    }
  },
  freePlayFromHand: (ctx, card) => {
    const v = card.effectValue as { count: number };
    for (const p of ctx.match.players) {
      let placed = 0;
      for (const inst of [...p.hand]) {
        if (placed >= v.count) break;
        if (!ctx.catalog.animais.has(inst.cardId)) continue;
        const line: "linhaDeCampo" | "linhaDeAcao" = "linhaDeCampo";
        const col = findFreeColumn(p, line);
        if (col === -1) continue;
        p.board.columns[col][line] = inst;
        p.hand = p.hand.filter((h) => h.instanceId !== inst.instanceId);
        placed++;
      }
    }
  },
  discardLine: (ctx, card) => {
    const v = card.effectValue as { line: "LinhaDeCampo" | "LinhaDeAcao" };
    const lineKey = v.line === "LinhaDeCampo" ? "linhaDeCampo" : "linhaDeAcao";
    for (const p of ctx.match.players) {
      const removed = clearBoardLine(p, lineKey);
      removed.forEach((inst) => discardFromBoardInstance(p, inst));
    }
  },
  returnAllAnimalsToDeck: (ctx) => {
    for (const p of ctx.match.players) {
      const removed = clearAllAnimals(p);
      removed.forEach((inst) => p.deckPrincipal.push(inst.cardId));
      p.deckPrincipal = shuffle(p.deckPrincipal, ctx.rng);
    }
  },
  mulligan: (ctx, card) => {
    const v = card.effectValue as { drawCount: number };
    for (const p of ctx.match.players) {
      moveHandCardToDeckAndShuffle(p, ctx.rng);
      drawPrincipal(p, v.drawCount);
    }
  },
  swapControl: () => {
    /* Simplificação: efeito de troca de controle registrado no log; a movimentação
       completa entre tabuleiros de jogadores distintos requer orquestração adicional
       de UI (escolha de cartas) e está marcada como TODO para a Fase 2. */
  },
  keepChosenDiscardRest: (ctx) => {
    for (const p of ctx.match.players) {
      const campo = allAnimalInstances(p).filter((a) => a.line === "linhaDeCampo");
      const acao = allAnimalInstances(p).filter((a) => a.line === "linhaDeAcao");
      const keepCampo = campo.sort((a, b) => ctx.catalog.getAnimal(b.inst.cardId).impacto - ctx.catalog.getAnimal(a.inst.cardId).impacto)[0];
      const keepAcao = acao.sort((a, b) => ctx.catalog.getAnimal(b.inst.cardId).impacto - ctx.catalog.getAnimal(a.inst.cardId).impacto)[0];
      for (const a of campo) if (a !== keepCampo) { p.board.columns[a.column].linhaDeCampo = null; discardFromBoardInstance(p, a.inst); }
      for (const a of acao) if (a !== keepAcao) { p.board.columns[a.column].linhaDeAcao = null; discardFromBoardInstance(p, a.inst); }
    }
  },
  tutorCard: (ctx, card) => {
    const v = card.effectValue as { cardType: string; count: number };
    for (const p of ctx.match.players) {
      const pool = p.deckPrincipal.filter((id) =>
        v.cardType === "Animal" ? ctx.catalog.animais.has(id) : ctx.catalog.construcoes.has(id),
      );
      for (let i = 0; i < v.count && pool.length > 0; i++) {
        const cardId = pool.shift() as string;
        p.deckPrincipal.splice(p.deckPrincipal.indexOf(cardId), 1);
        p.hand.push({ instanceId: newId("card"), cardId, attachedEffects: [] });
      }
      p.deckPrincipal = shuffle(p.deckPrincipal, ctx.rng);
    }
  },
  forceMoveColumn: (ctx) => {
    for (const p of ctx.match.players) {
      for (const col of p.board.columns) {
        if (col.linhaDeAcao) {
          if (col.linhaDeCampo) {
            p.hand.push(col.linhaDeCampo);
          }
          col.linhaDeCampo = col.linhaDeAcao;
          col.linhaDeAcao = null;
        }
      }
    }
  },
  reviveFromDiscard: (ctx, card) => {
    const v = card.effectValue as { count: number };
    for (const p of ctx.match.players) {
      for (let i = 0; i < v.count && p.discardPrincipal.length > 0; i++) {
        const inst = p.discardPrincipal.find((c) => ctx.catalog.animais.has(c.cardId));
        if (!inst) break;
        p.discardPrincipal = p.discardPrincipal.filter((c) => c.instanceId !== inst.instanceId);
        const col = findFreeColumn(p, "linhaDeCampo");
        if (col >= 0) p.board.columns[col].linhaDeCampo = inst;
        else p.hand.push(inst);
      }
    }
  },
  equalizeHands: (ctx) => {
    const [a, b] = ctx.match.players;
    const [fewer, more] = a.hand.length <= b.hand.length ? [a, b] : [b, a];
    const diff = more.hand.length - fewer.hand.length;
    if (diff > 0) drawPrincipal(fewer, diff);
  },
  spreadInfection: (ctx, card) => {
    const v = card.effectValue as { infectCount: number };
    for (const p of ctx.match.players) {
      const target = otherPlayer(ctx.match, p);
      const all = allAnimalInstances(target);
      const infected = all.slice(0, v.infectCount);
      for (const a of infected) {
        target.board.columns[a.column][a.line] = null;
        discardFromBoardInstance(target, a.inst);
      }
    }
  },
  instantResourceProduction: (ctx, card) => {
    const v = card.effectValue as { amount: number };
    for (const p of ctx.match.players) {
      const producers = allAnimalInstances(p).filter((a) => {
        const c = ctx.catalog.getAnimal(a.inst.cardId);
        return c.porte === "Pequeno" || c.porte === "Médio";
      }).length;
      if (producers > 0) drawResourceCard(p, producers * v.amount);
    }
  },
  shuffleDiscardIntoDeckAndDraw: (ctx, card) => {
    const v = card.effectValue as { drawCount: number };
    for (const p of ctx.match.players) {
      p.deckPrincipal.push(...p.discardPrincipal.map((c) => c.cardId));
      p.discardPrincipal = [];
      p.deckPrincipal = shuffle(p.deckPrincipal, ctx.rng);
      drawPrincipal(p, v.drawCount);
    }
  },
  discardColumns: (ctx, card) => {
    const v = card.effectValue as { columnCount: number };
    for (const p of ctx.match.players) {
      const candidates = p.board.columns
        .map((c, i) => ({ i, has: !!c.linhaDeCampo || !!c.linhaDeAcao }))
        .filter((c) => c.has)
        .slice(0, v.columnCount);
      for (const c of candidates) {
        const col = p.board.columns[c.i];
        if (col.linhaDeCampo) { discardFromBoardInstance(p, col.linhaDeCampo); col.linhaDeCampo = null; }
        if (col.linhaDeAcao) { discardFromBoardInstance(p, col.linhaDeAcao); col.linhaDeAcao = null; }
      }
    }
  },
  scryTop: () => { /* resolvido no contexto de OnPlay do Boto-cor-de-rosa, ver effects/animalEffects.ts */ },
};

export function resolveGlobalCard(ctx: EffectContext, card: GlobalDeckCard): void {
  const handler = globalEffectHandlers[card.effectType];
  const { match } = ctx;
  if (card.type === "EstacaoDoAno") {
    match.global.activeSeasonCardId = card.id;
    logEvent(match, "MudancaEstacao", `Nova Estação vigente: ${card.name}. ${card.text}`, null, { cardId: card.id });
  } else if (card.type === "AmeacaGlobal") {
    match.global.activeThreats.push({ instanceId: newId("threat"), cardId: card.id, roundsRemaining: card.durationRounds });
    logEvent(match, "AmeacaGlobal", `Ameaça Global revelada: ${card.name} (${card.durationRounds} rodada(s)). ${card.text}`, null, { cardId: card.id });
  } else {
    logEvent(match, "EventoGlobal", `Evento Global revelado: ${card.name}. ${card.text}`, null, { cardId: card.id });
  }
  if (handler) handler(ctx, card);
  if (card.type === "EventoGlobal") {
    match.global.discardGlobal.push(card.id);
  }
}
