import * as fs from "fs";
import * as path from "path";
import {
  AnimalCard,
  ConstructionCard,
  ActionCard,
  ResourceCard,
  EventGlobalCard,
  ThreatGlobalCard,
  SeasonCard,
  CardDatabase,
} from "@zooni/shared-types";

/**
 * Carrega o catálogo oficial de cartas a partir dos arquivos JSON em
 * `data/cards/`. Nenhuma carta é definida em código — adicionar uma carta
 * nova, uma expansão inteira, ou uma nova categoria é só adicionar/editar
 * um arquivo JSON aqui, sem tocar no motor.
 */
export function loadCardDatabase(cardsDir: string): CardDatabase {
  const read = <T>(file: string): T => {
    const full = path.join(cardsDir, file);
    if (!fs.existsSync(full)) return [] as unknown as T;
    return JSON.parse(fs.readFileSync(full, "utf-8")) as T;
  };

  return {
    animais: read<AnimalCard[]>("animais.json"),
    construcoes: read<ConstructionCard[]>("construcoes.json"),
    acoes: read<ActionCard[]>("acoes.json"),
    recursos: read<ResourceCard[]>("recursos.json"),
    eventos: read<EventGlobalCard[]>("eventos.json"),
    ameacas: read<ThreatGlobalCard[]>("ameacas.json"),
    estacoes: read<SeasonCard[]>("estacoes.json"),
  };
}

export class Catalog {
  readonly animais = new Map<string, AnimalCard>();
  readonly construcoes = new Map<string, ConstructionCard>();
  readonly acoes = new Map<string, ActionCard>();
  readonly recursos = new Map<string, ResourceCard>();
  readonly globalCards = new Map<string, EventGlobalCard | ThreatGlobalCard | SeasonCard>();

  constructor(db: CardDatabase) {
    db.animais.forEach((c) => this.animais.set(c.id, c));
    db.construcoes.forEach((c) => this.construcoes.set(c.id, c));
    db.acoes.forEach((c) => this.acoes.set(c.id, c));
    db.recursos.forEach((c) => this.recursos.set(c.id, c));
    db.eventos.forEach((c) => this.globalCards.set(c.id, c));
    db.ameacas.forEach((c) => this.globalCards.set(c.id, c));
    db.estacoes.forEach((c) => this.globalCards.set(c.id, c));
  }

  static fromDir(dir: string): Catalog {
    return new Catalog(loadCardDatabase(dir));
  }

  getAnimal(id: string): AnimalCard {
    const c = this.animais.get(id);
    if (!c) throw new Error(`Carta de animal desconhecida: ${id}`);
    return c;
  }

  getGlobal(id: string): EventGlobalCard | ThreatGlobalCard | SeasonCard {
    const c = this.globalCards.get(id);
    if (!c) throw new Error(`Carta global desconhecida: ${id}`);
    return c;
  }

  getConstruction(id: string): ConstructionCard {
    const c = this.construcoes.get(id);
    if (!c) throw new Error(`Construção desconhecida: ${id}`);
    return c;
  }

  getResource(id: string): ResourceCard {
    const c = this.recursos.get(id);
    if (!c) throw new Error(`Recurso desconhecido: ${id}`);
    return c;
  }

  /** Todos os IDs de Animal + Construção — usados para montar o Deck Principal. */
  allDeckPrincipalIds(): string[] {
    return [...this.animais.keys(), ...this.construcoes.keys()];
  }

  allResourceIds(): string[] {
    const ids: string[] = [];
    for (const r of this.recursos.values()) {
      for (let i = 0; i < r.copiesInDeck; i++) ids.push(r.id);
    }
    return ids;
  }

  /** Monta o Deck Global oficial (18 eventos + 18 ameaças + 4 estações = 40 cartas). */
  allGlobalDeckIds(): string[] {
    return [...this.globalCards.keys()];
  }
}
