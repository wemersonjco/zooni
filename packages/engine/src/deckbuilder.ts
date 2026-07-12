import { DECK_PRINCIPAL_SIZE } from "@zooni/shared-types";
import { Catalog } from "./catalog";

export const MAX_COPIES_PER_CARD = 4;

export interface DeckValidationResult {
  valid: boolean;
  errors: string[];
  size: number;
  curve: Record<number, number>;
}

/** Valida um Deck Principal (Animais + Construções) contra as regras oficiais:
 * 40 cartas, e um limite de cópias por carta (não especificado no Livro
 * Oficial legível — adotado um padrão comum de TCGs, documentado em
 * docs/RULES_NOTES.md, configurável via MAX_COPIES_PER_CARD). */
export function validateDeckPrincipal(cardIds: string[], catalog: Catalog): DeckValidationResult {
  const errors: string[] = [];
  const counts = new Map<string, number>();
  for (const id of cardIds) counts.set(id, (counts.get(id) ?? 0) + 1);

  for (const [id, count] of counts) {
    const isAnimal = catalog.animais.has(id);
    const isConstruction = catalog.construcoes.has(id);
    if (!isAnimal && !isConstruction) {
      errors.push(`Carta desconhecida ou de categoria inválida para o Deck Principal: ${id}`);
      continue;
    }
    if (count > MAX_COPIES_PER_CARD) {
      errors.push(`Máximo de ${MAX_COPIES_PER_CARD} cópias por carta excedido para ${id} (${count}).`);
    }
  }

  if (cardIds.length !== DECK_PRINCIPAL_SIZE) {
    errors.push(`O Deck Principal deve ter exatamente ${DECK_PRINCIPAL_SIZE} cartas (atual: ${cardIds.length}).`);
  }

  const curve: Record<number, number> = {};
  for (const id of cardIds) {
    const animal = catalog.animais.get(id);
    const cost = animal ? animal.cost : 0;
    curve[cost] = (curve[cost] ?? 0) + 1;
  }

  return { valid: errors.length === 0, errors, size: cardIds.length, curve };
}
