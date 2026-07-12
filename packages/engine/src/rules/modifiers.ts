import { MatchState } from "@zooni/shared-types";
import { Catalog } from "../catalog";

/**
 * Agrega os efeitos passivos atualmente ativos (Estação vigente + Ameaças em
 * campo) num objeto simples, consultado pelas regras de entrada/combate/
 * recursos. Mantém o motor "orientado a componentes": cada regra só olha os
 * campos que lhe interessam, sem precisar saber qual carta os originou.
 */
export interface ActiveModifiers {
  entryCostDelta: number; // Outono: -1 (min 0)
  entryCostMin: number;
  entryCostPorteMedioExtra: number; // Espécie Invasora: +1
  entryCostPorteGrandeExtra: number; // Espécie Invasora: +1
  impactoDelta: number; // Inverno: -1 (min 1)
  impactoMin: number;
  attackerImpactoPenalty: number; // Seca Prolongada: -1
  resourceProductionDisabled: boolean; // Seca Prolongada
  resourceProductionBonus: number; // Verão: +1
  abilitiesNullifiedGlobally: boolean; // Silêncio da Natureza
  movementBlocked: boolean; // Quarentena
  defenseRecoveryBlocked: boolean; // Degradação da Reserva
  constructionAbilitiesBlocked: boolean; // Instabilidade Geológica
  drawDisabled: boolean; // Escassez de Alimentos
  maxConstructions: number | null; // Embargo Ambiental
  blockedLineSlots: number; // Perda de Habitat
  maxAnimalsLinhaDeCampo: number | null; // Escassez de Abrigos
  restrictAttackersToEdges: boolean; // Eclipse Solar
}

export function getActiveModifiers(match: MatchState, catalog: Catalog): ActiveModifiers {
  const mods: ActiveModifiers = {
    entryCostDelta: 0,
    entryCostMin: 0,
    entryCostPorteMedioExtra: 0,
    entryCostPorteGrandeExtra: 0,
    impactoDelta: 0,
    impactoMin: 0,
    attackerImpactoPenalty: 0,
    resourceProductionDisabled: false,
    resourceProductionBonus: 0,
    abilitiesNullifiedGlobally: false,
    movementBlocked: false,
    defenseRecoveryBlocked: false,
    constructionAbilitiesBlocked: false,
    drawDisabled: false,
    maxConstructions: null,
    blockedLineSlots: 0,
    maxAnimalsLinhaDeCampo: null,
    restrictAttackersToEdges: false,
  };

  if (match.global.activeSeasonCardId) {
    const season = catalog.getGlobal(match.global.activeSeasonCardId);
    const v = season.effectValue as Record<string, unknown>;
    if (season.effectType === "entryCostModifier") {
      mods.entryCostDelta += (v.amount as number) ?? 0;
      mods.entryCostMin = Math.max(mods.entryCostMin, (v.min as number) ?? 0);
    }
    if (season.effectType === "statModifier" && v.stat === "impacto") {
      mods.impactoDelta += (v.amount as number) ?? 0;
      mods.impactoMin = Math.max(mods.impactoMin, (v.min as number) ?? 0);
    }
    if (season.effectType === "resourceProductionModifier") {
      mods.resourceProductionBonus += (v.amount as number) ?? 0;
    }
  }

  for (const threat of match.global.activeThreats) {
    const card = catalog.getGlobal(threat.cardId);
    const v = card.effectValue as Record<string, unknown>;
    switch (card.effectType) {
      case "entryCostModifier":
        mods.entryCostPorteMedioExtra += (v.porteMedio as number) ?? 0;
        mods.entryCostPorteGrandeExtra += (v.porteGrande as number) ?? 0;
        break;
      case "compoundDebuff":
        if (v.disableResourceProduction) mods.resourceProductionDisabled = true;
        if (typeof v.attackerImpactPenalty === "number") mods.attackerImpactoPenalty += v.attackerImpactPenalty;
        break;
      case "nullifyAbilities":
        if (card.effectTarget === "global") mods.abilitiesNullifiedGlobally = true;
        break;
      case "disableMovement":
        mods.movementBlocked = true;
        break;
      case "blockDefenseRecovery":
        mods.defenseRecoveryBlocked = true;
        break;
      case "disableConstructionAbilities":
        mods.constructionAbilitiesBlocked = true;
        break;
      case "disableDraw":
        mods.drawDisabled = true;
        break;
      case "reduceConstructionSlots":
        mods.maxConstructions = (v.maxConstructions as number) ?? mods.maxConstructions;
        break;
      case "reduceLineCapacity":
        if (typeof v.blockedSlots === "number") mods.blockedLineSlots += v.blockedSlots;
        if (typeof v.maxAnimals === "number") mods.maxAnimalsLinhaDeCampo = v.maxAnimals;
        break;
      case "restrictAttackers":
        mods.restrictAttackersToEdges = true;
        break;
      default:
        break;
    }
  }

  return mods;
}
