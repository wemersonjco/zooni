import { ActionResult, MatchState, PlayerAction, PlayerState } from "@zooni/shared-types";
import { Catalog } from "./catalog";
import { activePlayer, endTurn, runAutomaticPhasesAndEnterAcoes, checkVictory } from "./rules/turn";
import { getActiveModifiers } from "./rules/modifiers";
import { computeEntryCost, validateSacrifices, findInstanceAnywhere, removeInstanceFromBoard } from "./rules/entry";
import { resolveAttack } from "./rules/combat";
import { recoverDefesa } from "./rules/resources";
import { applyOnPlayAbilities, applyOnDiscardAbilities } from "./effects/animalEffects";
import { EffectContext, otherPlayer } from "./effects/context";
import { logEvent } from "./log";

export class Match {
  constructor(
    public state: MatchState,
    public catalog: Catalog,
    public rng: () => number = Math.random,
  ) {}

  private ctx(owner?: PlayerState): EffectContext {
    return { match: this.state, catalog: this.catalog, owner, rng: this.rng };
  }

  private findPlayer(playerId: string): PlayerState {
    const p = this.state.players.find((x) => x.playerId === playerId);
    if (!p) throw new Error("Jogador não encontrado na partida.");
    return p;
  }

  /** Ponto de entrada único para qualquer ator (humano, IA, cliente remoto). */
  applyAction(playerId: string, action: PlayerAction): ActionResult {
    if (this.state.status !== "in_progress") return { success: false, error: "A partida já terminou." };
    const player = this.findPlayer(playerId);
    const isActive = activePlayer(this.state).playerId === playerId;
    if (!isActive && action.type !== "CONCEDE") {
      return { success: false, error: "Não é o turno deste jogador." };
    }
    if (this.state.phase !== "Acoes" && action.type !== "CONCEDE") {
      return { success: false, error: `Ação indisponível na fase ${this.state.phase}.` };
    }

    switch (action.type) {
      case "PLAY_ANIMAL":
        return this.playAnimal(player, action);
      case "PLAY_CONSTRUCTION":
        return this.playConstruction(player, action);
      case "ACTIVATE_CONSTRUCTION":
        return { success: false, error: "Nenhuma Construção cadastrada nesta versão dos dados (ver docs/RULES_NOTES.md §5)." };
      case "MOVE_ANIMAL":
        return this.moveAnimal(player, action);
      case "ATTACK":
        return this.attack(player, action);
      case "RECOVER_DEFESA":
        return this.recoverDefesaAction(player);
      case "DRAW_CARD":
        return { success: false, error: "A compra é automática na fase de Compra." };
      case "END_ACOES_PHASE":
      case "END_TURN":
        endTurn(this.state, this.catalog, this.rng);
        checkVictory(this.state);
        return { success: true };
      case "CONCEDE": {
        const winner = otherPlayer(this.state, player);
        this.state.status = "finished";
        this.state.winnerPlayerId = winner.playerId;
        logEvent(this.state, "Derrota", `${player.displayName} desistiu da partida.`, player.playerId);
        logEvent(this.state, "Vitoria", `${winner.displayName} venceu por desistência.`, winner.playerId);
        return { success: true };
      }
      default:
        return { success: false, error: "Ação desconhecida." };
    }
  }

  /** Chamado uma única vez, após createMatch(), para rodar as fases automáticas do 1º turno. */
  start(): void {
    runAutomaticPhasesAndEnterAcoes(this.state, this.catalog, this.rng);
  }

  private spendPA(player: PlayerState, amount: number): boolean {
    if (player.paRemaining < amount) return false;
    player.paRemaining -= amount;
    return true;
  }

  private playAnimal(player: PlayerState, action: Extract<PlayerAction, { type: "PLAY_ANIMAL" }>): ActionResult {
    const handIdx = player.hand.findIndex((h) => h.instanceId === action.handInstanceId);
    if (handIdx === -1) return { success: false, error: "Carta não está na mão." };
    const handCard = player.hand[handIdx];
    const card = this.catalog.animais.get(handCard.cardId);
    if (!card) return { success: false, error: "Só é possível jogar Animais com esta ação (Construções usam PLAY_CONSTRUCTION)." };

    const mods = getActiveModifiers(this.state, this.catalog);
    const requiredCost = computeEntryCost(card, mods);
    const sac = validateSacrifices(player, requiredCost, action.sacrificeInstanceIds);
    if (!sac.valid) return { success: false, error: sac.error };

    const col = player.board.columns[action.column];
    if (!col) return { success: false, error: "Coluna inválida." };
    const targetSlot = action.line === "LinhaDeCampo" ? "linhaDeCampo" : "linhaDeAcao";
    if (col[targetSlot] !== null) return { success: false, error: "Espaço já ocupado." };

    if (!this.spendPA(player, 1)) return { success: false, error: "Pontos de Ação insuficientes." };

    for (const sacId of action.sacrificeInstanceIds) {
      const inst = removeInstanceFromBoard(player, sacId);
      if (inst) {
        applyOnDiscardAbilities(this.ctx(player), player, inst);
        logEvent(this.state, "Sacrificio", `${player.displayName} sacrifica 1 animal para invocar ${card.name}.`, player.playerId, {
          sacrificedInstanceId: sacId,
        });
      }
    }

    player.hand.splice(handIdx, 1);
    col[targetSlot] = handCard;
    logEvent(
      this.state,
      "Invocacao",
      `${player.displayName} invoca ${card.name} na ${action.line}, coluna ${action.column + 1}.`,
      player.playerId,
      { cardId: card.id },
    );

    applyOnPlayAbilities(this.ctx(player), player, handCard);
    return { success: true };
  }

  private playConstruction(player: PlayerState, action: Extract<PlayerAction, { type: "PLAY_CONSTRUCTION" }>): ActionResult {
    const handIdx = player.hand.findIndex((h) => h.instanceId === action.handInstanceId);
    if (handIdx === -1) return { success: false, error: "Carta não está na mão." };
    const handCard = player.hand[handIdx];
    const card = this.catalog.construcoes.get(handCard.cardId);
    if (!card) return { success: false, error: "Carta não é uma Construção." };
    const mods = getActiveModifiers(this.state, this.catalog);
    const maxSlots = mods.maxConstructions ?? player.board.construcoes.length;
    const occupied = player.board.construcoes.filter((c) => c !== null).length;
    if (occupied >= maxSlots) return { success: false, error: "Sem espaço de Construção disponível." };
    if (action.slot < 0 || action.slot >= player.board.construcoes.length || player.board.construcoes[action.slot] !== null) {
      return { success: false, error: "Slot de Construção inválido ou ocupado." };
    }
    if (!this.spendPA(player, card.paCostToPlay || 1)) return { success: false, error: "Pontos de Ação insuficientes." };
    player.hand.splice(handIdx, 1);
    player.board.construcoes[action.slot] = handCard;
    logEvent(this.state, "Construcao", `${player.displayName} constrói ${card.name}.`, player.playerId, { cardId: card.id });
    return { success: true };
  }

  private moveAnimal(player: PlayerState, action: Extract<PlayerAction, { type: "MOVE_ANIMAL" }>): ActionResult {
    const mods = getActiveModifiers(this.state, this.catalog);
    if (mods.movementBlocked) return { success: false, error: "Movimentação bloqueada por uma Ameaça ativa (Quarentena)." };
    const inst = findInstanceAnywhere(player, action.instanceId);
    if (!inst) return { success: false, error: "Animal não encontrado em campo." };
    const card = this.catalog.getAnimal(inst.cardId);
    const isFree = !inst.abilitiesNullified && card.abilities.some((a) => a.effectType === "freeMovement");

    let foundColumn = -1;
    let foundFrom: "linhaDeCampo" | "linhaDeAcao" | null = null;
    for (let i = 0; i < player.board.columns.length; i++) {
      const col = player.board.columns[i];
      if (col.linhaDeCampo?.instanceId === inst.instanceId) {
        foundColumn = i;
        foundFrom = "linhaDeCampo";
        break;
      }
      if (col.linhaDeAcao?.instanceId === inst.instanceId) {
        foundColumn = i;
        foundFrom = "linhaDeAcao";
        break;
      }
    }
    if (foundColumn === -1 || foundFrom === null) return { success: false, error: "Animal não encontrado." };

    const column: number = foundColumn;
    const from: "linhaDeCampo" | "linhaDeAcao" = foundFrom;
    const to: "linhaDeCampo" | "linhaDeAcao" = from === "linhaDeCampo" ? "linhaDeAcao" : "linhaDeCampo";

    if (player.board.columns[column][to] !== null) return { success: false, error: "Posição de destino ocupada." };

    if (!isFree && !this.spendPA(player, 1)) return { success: false, error: "Pontos de Ação insuficientes." };

    player.board.columns[column][from] = null;
    player.board.columns[column][to] = inst;
    logEvent(
      this.state,
      "Movimento",
      `${player.displayName} move ${card.name} para a ${to === "linhaDeAcao" ? "Linha de Ação" : "Linha de Campo"}.`,
      player.playerId,
    );
    return { success: true };
  }

  private attack(player: PlayerState, action: Extract<PlayerAction, { type: "ATTACK" }>): ActionResult {
    const inst = findInstanceAnywhere(player, action.instanceId);
    if (!inst) return { success: false, error: "Animal não encontrado em campo." };
    const mods = getActiveModifiers(this.state, this.catalog);

    if (mods.restrictAttackersToEdges) {
      const column = player.board.columns.findIndex((c) => c.linhaDeAcao?.instanceId === inst.instanceId);
      const isEdge = column === 0 || column === player.board.columns.length - 1;
      const inLinhaDeAcao = player.board.columns.some((c) => c.linhaDeAcao?.instanceId === inst.instanceId);
      if (inLinhaDeAcao && !isEdge) {
        return { success: false, error: "Eclipse Solar: só animais nas extremidades da Linha de Ação podem atacar." };
      }
    }

    if (!this.spendPA(player, 1)) return { success: false, error: "Pontos de Ação insuficientes." };
    const defender = otherPlayer(this.state, player);
    const result = resolveAttack(this.state, this.catalog, player, defender, inst, mods);
    if (!result.success) return { success: false, error: result.error };
    checkVictory(this.state);
    return { success: true };
  }

  private recoverDefesaAction(player: PlayerState): ActionResult {
    const mods = getActiveModifiers(this.state, this.catalog);
    if (!this.spendPA(player, 1)) return { success: false, error: "Pontos de Ação insuficientes." };
    const res = recoverDefesa(player, mods);
    if (!res.success) {
      player.paRemaining += 1;
      return { success: false, error: res.error };
    }
    logEvent(this.state, "Cura", `${player.displayName} recupera 1 ponto de Defesa (2 Recursos).`, player.playerId);
    return { success: true };
  }
}
