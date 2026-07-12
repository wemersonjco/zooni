import { newTestMatch } from "./helpers";
import { decideAIAction } from "../src/ai";
import { saveMatch, loadMatch } from "../src/serialize";

describe("Partida completa (integração)", () => {
  it("primeira rodada não compra carta (Livro §4)", () => {
    const { match } = newTestMatch();
    expect(match.state.players[0].hand.length).toBe(5); // só a mão inicial
  });

  it("revela uma carta do Deck Global no início de cada turno", () => {
    const { match } = newTestMatch();
    expect(match.state.global.deckGlobal.length).toBe(39); // 40 - 1 revelada no start()
  });

  it("cada jogador tem 2 PA na Fase de Ações", () => {
    const { match } = newTestMatch();
    expect(match.state.players[0].paRemaining).toBe(2);
  });

  it("END_TURN alterna o jogador ativo e roda as fases automáticas do próximo turno", () => {
    const { match } = newTestMatch();
    const firstActive = match.state.activePlayerIndex;
    const result = match.applyAction(match.state.players[firstActive].playerId, { type: "END_TURN" });
    expect(result.success).toBe(true);
    expect(match.state.activePlayerIndex).not.toBe(firstActive);
    expect(match.state.phase).toBe("Acoes");
  });

  it("simula uma partida inteira até o fim usando IA Média (prioriza ataques) e chega a um vencedor", () => {
    // Observação: com a IA Fácil (escolhas 100% aleatórias) a partida pode
    // demorar centenas de turnos para terminar, porque ela troca animais
    // recém-posicionados na Linha de Ação por novas invocações antes de
    // atacar — isso é o comportamento esperado de uma IA "fraca e aleatória",
    // não um bug do motor. Este teste usa a IA Média (que sempre prioriza
    // ATTACK quando disponível) para validar que o motor efetivamente
    // converge a um vencedor em um número razoável de turnos.
    const { match, catalog } = newTestMatch(7);
    let safety = 0;
    const SAFETY_LIMIT = 3000;
    while (match.state.status === "in_progress" && safety < SAFETY_LIMIT) {
      const activeId = match.state.players[match.state.activePlayerIndex].playerId;
      const action = decideAIAction(match.state, catalog, activeId, "Medio", match.rng);
      match.applyAction(activeId, action);
      if (action.type !== "END_TURN" && action.type !== "END_ACOES_PHASE") {
        const active = match.state.players.find((p) => p.playerId === activeId)!;
        if (active.paRemaining <= 0) match.applyAction(activeId, { type: "END_TURN" });
      }
      safety++;
    }
    expect(safety).toBeLessThan(SAFETY_LIMIT);
    expect(match.state.status).toBe("finished");
    expect(match.state.winnerPlayerId).not.toBeNull();
    expect(match.state.log.length).toBeGreaterThan(0);
  });

  it("é possível salvar e restaurar uma partida (replay)", () => {
    const { match } = newTestMatch();
    const snapshot = saveMatch(match.state);
    const restored = loadMatch(snapshot);
    expect(restored.matchId).toBe(match.state.matchId);
    expect(restored.log.length).toBe(match.state.log.length);
  });
});
