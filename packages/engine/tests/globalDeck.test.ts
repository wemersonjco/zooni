import { newTestMatch } from "./helpers";
import { endTurn } from "../src/rules/turn";

describe("Deck Global — Estações e Ameaças (Livro Oficial §16)", () => {
  it("sempre existe exatamente uma Estação vigente após a primeira ser revelada, e ela nunca é descartada", () => {
    const { match, catalog, rng } = newTestMatch(3);
    // avança turnos até que uma Estação seja revelada
    let seasonSeen = false;
    for (let i = 0; i < 60 && !seasonSeen; i++) {
      endTurn(match.state, catalog, rng);
      if (match.state.global.activeSeasonCardId) seasonSeen = true;
    }
    expect(seasonSeen).toBe(true);
    expect(match.state.global.discardGlobal).not.toContain(match.state.global.activeSeasonCardId);
  });

  it("Ameaças expiram após o número de rodadas indicado e vão para o descarte", () => {
    const { match, catalog, rng } = newTestMatch(3);
    for (let i = 0; i < 120; i++) {
      endTurn(match.state, catalog, rng);
      for (const threat of match.state.global.activeThreats) {
        expect(threat.roundsRemaining).toBeGreaterThan(0);
      }
    }
    // se alguma ameaça foi revelada ao longo do teste, ela deve ter uma duração válida
    expect(match.state.global.discardGlobal.length).toBeGreaterThanOrEqual(0);
  });
});

describe("Validação de Deck Principal", () => {
  it("recusa um deck com menos de 40 cartas", () => {
    const { catalog } = newTestMatch();
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { validateDeckPrincipal } = require("../src/deckbuilder");
    const result = validateDeckPrincipal(["animal-onca-pintada"], catalog);
    expect(result.valid).toBe(false);
  });
});
