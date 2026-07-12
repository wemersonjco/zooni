import { computeEntryCost } from "../src/rules/entry";
import { loadTestCatalog } from "./helpers";
import { ActiveModifiers } from "../src/rules/modifiers";

const noMods: ActiveModifiers = {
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

describe("Custo de entrada por Porte (Livro Oficial §7/§12)", () => {
  const catalog = loadTestCatalog();

  it("Porte Pequeno custa 0 sacrifícios", () => {
    const card = catalog.getAnimal("animal-axolote");
    expect(computeEntryCost(card, noMods)).toBe(0);
  });

  it("Porte Médio custa 1 sacrifício", () => {
    const card = catalog.getAnimal("animal-arara-azul");
    expect(computeEntryCost(card, noMods)).toBe(1);
  });

  it("Porte Grande custa 2 sacrifícios", () => {
    const card = catalog.getAnimal("animal-onca-pintada");
    expect(computeEntryCost(card, noMods)).toBe(2);
  });

  it("Outono reduz o custo em 1 (mínimo 0)", () => {
    const card = catalog.getAnimal("animal-onca-pintada");
    const mods = { ...noMods, entryCostDelta: -1 };
    expect(computeEntryCost(card, mods)).toBe(1);
    const pequeno = catalog.getAnimal("animal-axolote");
    expect(computeEntryCost(pequeno, mods)).toBe(0); // não fica negativo
  });

  it("Espécie Invasora soma +1 para Médio e +1 adicional para Grande", () => {
    const medio = catalog.getAnimal("animal-lobo-guara");
    const grande = catalog.getAnimal("animal-panda-gigante");
    const mods = { ...noMods, entryCostPorteMedioExtra: 1, entryCostPorteGrandeExtra: 1 };
    expect(computeEntryCost(medio, mods)).toBe(2);
    expect(computeEntryCost(grande, mods)).toBe(3);
  });
});
