import { newTestMatch } from "./helpers";
import { produceResourcesForPlayer, recoverDefesa } from "../src/rules/resources";
import { getActiveModifiers } from "../src/rules/modifiers";
import { CardInstance } from "@zooni/shared-types";

describe("Sistema de Recursos (Livro Oficial §7/§8/§9)", () => {
  it("animais de Porte Pequeno e Médio produzem 1 Recurso por turno cada; Grande não produz", () => {
    const { match, catalog } = newTestMatch();
    const [p1] = match.state.players;
    p1.handRecursos = [];
    const pequeno: CardInstance = { instanceId: "a", cardId: "animal-axolote", attachedEffects: [] };
    const medio: CardInstance = { instanceId: "b", cardId: "animal-arara-azul", attachedEffects: [] };
    const grande: CardInstance = { instanceId: "c", cardId: "animal-onca-pintada", attachedEffects: [] };
    p1.board.columns[0].linhaDeCampo = pequeno;
    p1.board.columns[1].linhaDeCampo = medio;
    p1.board.columns[2].linhaDeCampo = grande;

    const mods = getActiveModifiers(match.state, catalog);
    produceResourcesForPlayer(match.state, catalog, p1, mods);

    expect(p1.handRecursos.length).toBe(2); // pequeno + médio produzem; grande não
  });

  it("recuperar Defesa gasta 2 Recursos da mão e soma 1 ponto de Defesa (máx. 8)", () => {
    const { match, catalog } = newTestMatch();
    const [p1] = match.state.players;
    p1.defesa = 3;
    p1.handRecursos = [
      { instanceId: "r1", cardId: "recurso-agua", attachedEffects: [] },
      { instanceId: "r2", cardId: "recurso-habitat", attachedEffects: [] },
    ];
    const mods = getActiveModifiers(match.state, catalog);
    const result = recoverDefesa(p1, mods);
    expect(result.success).toBe(true);
    expect(p1.defesa).toBe(4);
    expect(p1.handRecursos.length).toBe(0);
    expect(p1.discardRecursos.length).toBe(2);
  });

  it("não é possível recuperar Defesa acima do máximo (8)", () => {
    const { match, catalog } = newTestMatch();
    const [p1] = match.state.players;
    p1.defesa = 8;
    p1.handRecursos = [
      { instanceId: "r1", cardId: "recurso-agua", attachedEffects: [] },
      { instanceId: "r2", cardId: "recurso-habitat", attachedEffects: [] },
    ];
    const mods = getActiveModifiers(match.state, catalog);
    const result = recoverDefesa(p1, mods);
    expect(result.success).toBe(false);
  });
});
