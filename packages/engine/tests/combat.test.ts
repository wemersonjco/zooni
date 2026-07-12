import { newTestMatch } from "./helpers";
import { getActiveModifiers } from "../src/rules/modifiers";
import { resolveAttack } from "../src/rules/combat";
import { CardInstance } from "@zooni/shared-types";

describe("Combate (ver docs/RULES_NOTES.md §2/§3)", () => {
  it("um ataque reduz primeiro a Defesa da Reserva adversária, não a Vida, enquanto Defesa > 0", () => {
    const { match, catalog } = newTestMatch();
    const [p1, p2] = match.state.players;
    p2.defesa = 5;
    const instance: CardInstance = { instanceId: "i1", cardId: "animal-onca-pintada", attachedEffects: [] };
    p1.board.columns[0].linhaDeAcao = instance;

    const mods = getActiveModifiers(match.state, catalog);
    const result = resolveAttack(match.state, catalog, p1, p2, instance, mods);

    expect(result.success).toBe(true);
    expect(result.damageToDefesa).toBe(4); // Impacto da Onça-pintada = 4
    expect(result.damageToVida).toBe(0);
    expect(p2.defesa).toBe(1);
    expect(p2.vida).toBe(20);
  });

  it("quando a Defesa chega a 0, os ataques seguintes causam dano direto à Vida", () => {
    const { match, catalog } = newTestMatch();
    const [p1, p2] = match.state.players;
    p2.defesa = 0;
    const instance: CardInstance = { instanceId: "i1", cardId: "animal-onca-pintada", attachedEffects: [] };
    p1.board.columns[0].linhaDeAcao = instance;

    const mods = getActiveModifiers(match.state, catalog);
    const result = resolveAttack(match.state, catalog, p1, p2, instance, mods);

    expect(result.damageToDefesa).toBe(0);
    expect(result.damageToVida).toBe(4);
    expect(p2.vida).toBe(16);
  });

  it("Leopardo-das-neves ignora a Defesa e ataca a Vida diretamente (Passos Silenciosos)", () => {
    const { match, catalog } = newTestMatch();
    const [p1, p2] = match.state.players;
    p2.defesa = 8;
    const instance: CardInstance = { instanceId: "i1", cardId: "animal-leopardo-das-neves", attachedEffects: [] };
    p1.board.columns[0].linhaDeAcao = instance;

    const mods = getActiveModifiers(match.state, catalog);
    const result = resolveAttack(match.state, catalog, p1, p2, instance, mods);

    expect(result.damageToDefesa).toBe(0);
    expect(result.damageToVida).toBe(2); // Impacto do Leopardo-das-neves = 2
    expect(p2.defesa).toBe(8);
    expect(p2.vida).toBe(18);
  });

  it("um animal não pode atacar duas vezes no mesmo turno", () => {
    const { match, catalog } = newTestMatch();
    const [p1, p2] = match.state.players;
    const instance: CardInstance = { instanceId: "i1", cardId: "animal-onca-pintada", attachedEffects: [], tappedForAttackThisTurn: true };
    p1.board.columns[0].linhaDeAcao = instance;
    const mods = getActiveModifiers(match.state, catalog);
    const result = resolveAttack(match.state, catalog, p1, p2, instance, mods);
    expect(result.success).toBe(false);
  });
});
