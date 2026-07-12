import { AnimalCard, CardInstance, MatchState, PlayerState } from "@zooni/shared-types";
import { Catalog } from "../catalog";
import { clamp } from "../util";
import { ActiveModifiers } from "./modifiers";
import { logEvent } from "../log";

/**
 * Resolução de ataque — ver docs/RULES_NOTES.md seção 2 e 3 para a
 * justificativa desta decisão de design: seguindo o Livro Oficial (§14),
 * animais SEMPRE atacam a Reserva adversária diretamente (nunca outro
 * animal); seguindo o prompt original + Livro §9, o dano é aplicado
 * primeiro contra a Defesa da Reserva e só atinge a Vida quando a Defesa
 * chega a 0. Habilidades específicas (Leopardo-das-neves ignora Defesa;
 * Rinoceronte-negro é forçado a atingir só a Defesa enquanto ela existir)
 * são aplicadas por cima dessa regra padrão.
 */
export function computeEffectiveImpacto(card: AnimalCard, instance: CardInstance, mods: ActiveModifiers): number {
  let impacto = instance.currentImpacto ?? card.impacto;
  impacto += mods.impactoDelta;
  impacto = Math.max(impacto, mods.impactoMin || 0);
  impacto += mods.attackerImpactoPenalty;
  return Math.max(0, impacto);
}

export interface AttackResult {
  success: boolean;
  error?: string;
  damageToDefesa: number;
  damageToVida: number;
  targetDefeated: boolean;
}

export function resolveAttack(
  match: MatchState,
  catalog: Catalog,
  attacker: PlayerState,
  defender: PlayerState,
  instance: CardInstance,
  mods: ActiveModifiers,
): AttackResult {
  const card = catalog.getAnimal(instance.cardId);

  if (instance.tappedForAttackThisTurn) {
    return { success: false, error: "Este animal já atacou neste turno.", damageToDefesa: 0, damageToVida: 0, targetDefeated: false };
  }

  const ability = instance.abilitiesNullified ? undefined : card.abilities.find((a) => a.effectTrigger === "OnAttack");
  const ignoresDefense = ability?.effectType === "ignoreDefense";
  const forcesDefenseOnly = ability?.effectType === "forceAttackTarget";

  const impacto = computeEffectiveImpacto(card, instance, mods);
  let damageToDefesa = 0;
  let damageToVida = 0;

  if (impacto <= 0) {
    instance.tappedForAttackThisTurn = true;
    return { success: true, damageToDefesa: 0, damageToVida: 0, targetDefeated: false };
  }

  if (ignoresDefense) {
    // Passos Silenciosos (Leopardo-das-neves): ignora a Defesa por completo.
    damageToVida = impacto;
    defender.vida = clamp(defender.vida - damageToVida, 0, 20);
  } else if (defender.defesa > 0) {
    // Regra padrão (RULES_NOTES §3): todo ataque reduz primeiro a Defesa.
    // forcesDefenseOnly (Quebra-Muralhas) reforça esse mesmo comportamento
    // para o Rinoceronte-negro; sem sobra de dano para a Vida no mesmo ataque.
    damageToDefesa = Math.min(defender.defesa, impacto);
    defender.defesa -= damageToDefesa;
  } else {
    damageToVida = impacto;
    defender.vida = clamp(defender.vida - damageToVida, 0, 20);
  }
  void forcesDefenseOnly;

  instance.tappedForAttackThisTurn = true;

  logEvent(
    match,
    "Ataque",
    `${card.name} ataca a Reserva de ${defender.displayName}${damageToDefesa ? ` (${damageToDefesa} na Defesa)` : ""}${damageToVida ? ` (${damageToVida} na Vida)` : ""}.`,
    attacker.playerId,
    { cardId: card.id, damageToDefesa, damageToVida },
  );
  if (damageToDefesa || damageToVida) {
    logEvent(match, "Dano", `Reserva de ${defender.displayName}: Defesa ${defender.defesa}, Vida ${defender.vida}.`, defender.playerId);
  }

  return { success: true, damageToDefesa, damageToVida, targetDefeated: defender.vida <= 0 };
}

/** Recupera Defesa gastando Recursos (Livro §9: 2 Recursos -> +1 Defesa, custa 1 PA). */
export const RECURSOS_POR_PONTO_DE_DEFESA = 2;
export const MAX_DEFESA_VALUE = 8;
