import * as path from "path";
import { Catalog } from "../src/catalog";
import { createMatch, NewPlayerConfig } from "../src/match";
import { Match } from "../src/engine";
import { mulberry32 } from "../src/util";

export function loadTestCatalog(): Catalog {
  return Catalog.fromDir(path.join(__dirname, "../../../data/cards"));
}

/** Monta um Deck Principal de 40 cartas repetindo os 12 Animais disponíveis (4 cópias cada = 48, corta em 40). */
export function buildFullDeck(catalog: Catalog): string[] {
  const ids = [...catalog.animais.keys()];
  const deck: string[] = [];
  let i = 0;
  while (deck.length < 40) {
    deck.push(ids[i % ids.length]);
    i++;
  }
  return deck;
}

export function newTestMatch(seed = 42) {
  const catalog = loadTestCatalog();
  const rng = mulberry32(seed);
  const p1: NewPlayerConfig = { playerId: "p1", displayName: "Jogador 1", deckPrincipalIds: buildFullDeck(catalog) };
  const p2: NewPlayerConfig = { playerId: "p2", displayName: "Jogador 2", deckPrincipalIds: buildFullDeck(catalog), isAI: true, aiDifficulty: "Facil" };
  const state = createMatch("match_test", "local", p1, p2, catalog, rng);
  const match = new Match(state, catalog, rng);
  match.start();
  return { match, catalog, rng };
}
