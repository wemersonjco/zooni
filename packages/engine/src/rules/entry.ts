import { AnimalCard, CardInstance, PlayerState } from "@zooni/shared-types";
import { clamp } from "../util";
import { ActiveModifiers } from "./modifiers";

/**
 * Custo de sacrifícios para um Animal entrar em campo, conforme seu Porte
 * (regra idêntica no prompt original e no Livro Oficial §7/§12):
 *   Pequeno = 0, Médio = 1, Grande = 2
 * Modificada por Estação vigente (Outono: -1, mín. 0) e Ameaças
 * (Espécie Invasora: +1 Médio / +1 Grande adicional).
 */
export function computeEntryCost(card: AnimalCard, mods: ActiveModifiers): number {
  const base = card.porte === "Pequeno" ? 0 : card.porte === "Médio" ? 1 : 2;
  let extra = 0;
  if (card.porte === "Médio") extra += mods.entryCostPorteMedioExtra;
  if (card.porte === "Grande") extra += mods.entryCostPorteGrandeExtra;
  const total = base + extra + mods.entryCostDelta;
  return clamp(total, mods.entryCostMin, 99);
}

/**
 * O sistema sacrifica automaticamente os animais escolhidos pelo jogador
 * (conforme "SISTEMA DE CUSTO" do briefing): o cliente informa quais
 * instâncias deseja sacrificar; o motor apenas valida a quantidade e o
 * local (devem estar na Linha de Ação da carta que está entrando, quando a
 * carta específica exigir isso — ex.: Onça-pintada, Rinoceronte-negro,
 * Panda-gigante, Leopardo-das-neves, Tartaruga-verde exigem sacrifícios
 * vindos da própria Linha de Ação; Arara-azul e Lobo-guará idem).
 */
export function validateSacrifices(
  player: PlayerState,
  requiredCount: number,
  chosenInstanceIds: string[],
): { valid: boolean; error?: string } {
  if (chosenInstanceIds.length !== requiredCount) {
    return { valid: false, error: `É necessário sacrificar exatamente ${requiredCount} animal(is).` };
  }
  const boardInstanceIds = new Set<string>();
  for (const col of player.board.columns) {
    if (col.linhaDeAcao) boardInstanceIds.add(col.linhaDeAcao.instanceId);
    if (col.linhaDeCampo) boardInstanceIds.add(col.linhaDeCampo.instanceId);
  }
  for (const id of chosenInstanceIds) {
    if (!boardInstanceIds.has(id)) {
      return { valid: false, error: `Animal ${id} não está em campo para ser sacrificado.` };
    }
  }
  return { valid: true };
}

export function findInstanceAnywhere(player: PlayerState, instanceId: string): CardInstance | null {
  for (const col of player.board.columns) {
    if (col.linhaDeAcao?.instanceId === instanceId) return col.linhaDeAcao;
    if (col.linhaDeCampo?.instanceId === instanceId) return col.linhaDeCampo;
  }
  return null;
}

export function removeInstanceFromBoard(player: PlayerState, instanceId: string): CardInstance | null {
  for (const col of player.board.columns) {
    if (col.linhaDeAcao?.instanceId === instanceId) {
      const inst = col.linhaDeAcao;
      col.linhaDeAcao = null;
      return inst;
    }
    if (col.linhaDeCampo?.instanceId === instanceId) {
      const inst = col.linhaDeCampo;
      col.linhaDeCampo = null;
      return inst;
    }
  }
  return null;
}
