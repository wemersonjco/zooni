import { loadTestCatalog } from "./helpers";

describe("Catalog", () => {
  it("carrega exatamente 12 Animais", () => {
    const catalog = loadTestCatalog();
    expect(catalog.animais.size).toBe(12);
  });

  it("carrega exatamente 18 Eventos + 18 Ameaças + 4 Estações = 40 cartas no Deck Global", () => {
    const catalog = loadTestCatalog();
    const eventos = [...catalog.globalCards.values()].filter((c) => c.type === "EventoGlobal");
    const ameacas = [...catalog.globalCards.values()].filter((c) => c.type === "AmeacaGlobal");
    const estacoes = [...catalog.globalCards.values()].filter((c) => c.type === "EstacaoDoAno");
    expect(eventos.length).toBe(18);
    expect(ameacas.length).toBe(18);
    expect(estacoes.length).toBe(4);
    expect(catalog.allGlobalDeckIds().length).toBe(40);
  });

  it("Deck de Recursos possui exatamente 20 cartas (5 tipos x 4 cópias)", () => {
    const catalog = loadTestCatalog();
    expect(catalog.allResourceIds().length).toBe(20);
  });
});
