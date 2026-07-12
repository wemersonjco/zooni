/**
 * Tipos de dados de carta do ZOONI. Todas as cartas do jogo (independentemente
 * do tipo) são carregadas a partir de JSON — nenhuma carta é "hard-coded" em
 * código. Novas cartas / expansões só exigem novos arquivos JSON em `data/cards`.
 */

export type CardType = "Animal" | "Construcao" | "Acao" | "Recurso" | "EventoGlobal" | "AmeacaGlobal" | "EstacaoDoAno";

export type Porte = "Pequeno" | "Médio" | "Grande";

export type Classe =
  | "Predador"
  | "Herbívoro"
  | "Defensor"
  | "Suporte"
  | "Anfíbio"
  | (string & {});

export type StatusIUCN = "LC" | "NT" | "VU" | "EN" | "CR" | "EW" | "EX";

export type Rarity = "Comum" | "Incomum" | "Raro" | "Épico" | "Lendário";

/**
 * Gatilhos suportados pelo motor de efeitos. O motor é orientado a
 * componentes: cada efeito é resolvido por um handler registrado por
 * `effectType`, nunca por um switch gigante acoplado a IDs de carta.
 */
export type EffectTrigger =
  | "OnPlay"
  | "OnAttack"
  | "OnMove"
  | "OnDestroy"
  | "OnDiscard"
  | "OnSacrifice"
  | "OnTurnStart"
  | "OnTurnEnd"
  | "OnRoundStart"
  | "OnRoundEnd"
  | "OnGlobalCard"
  | "OnSeasonChange"
  | "OnConstructionBuilt"
  | "OnAnimalSummoned"
  | "OnAnimalDies"
  | "OnDamage"
  | "OnHeal";

export type EffectDuration =
  | "Instantaneo"
  | "Instantâneo"
  | "Permanente"
  | "Condicional"
  | "EnquantoEmJogo"
  | "AteProximaEstacao"
  | "Rodadas";

export interface CardAbility {
  name: string;
  text: string;
  effectType: string;
  effectTrigger: EffectTrigger;
  effectTarget: string;
  effectValue: Record<string, unknown>;
  effectDuration: EffectDuration;
}

export interface AnimalCard {
  id: string;
  number: string;
  name: string;
  scientificName: string;
  type: "Animal";
  classe: Classe;
  porte: Porte;
  bioma: string;
  statusIUCN: StatusIUCN;
  /** Impacto = valor de ataque contra a Reserva adversária. */
  impacto: number;
  vida: number | null;
  /** custo em sacrifícios, derivado do Porte (0/1/2) mas pode ser sobrescrito por efeitos ativos (Estações/Ameaças). */
  cost: number;
  rarity: Rarity;
  image: string;
  imageAlt: string | null;
  flavor: string;
  entradaEmJogo: string;
  abilities: CardAbility[];
}

export interface ConstructionCard {
  id: string;
  name: string;
  type: "Construcao";
  image: string;
  text: string;
  flavor?: string;
  paCostToPlay: number;
  abilities: CardAbility[];
}

export interface ActionCard {
  id: string;
  name: string;
  type: "Acao";
  image: string;
  text: string;
  flavor?: string;
  paCost: number;
  abilities: CardAbility[];
}

export interface ResourceCard {
  id: string;
  name: string;
  type: "Recurso";
  image: string;
  text: string;
  effectType: "gainResource";
  effectValue: { amount: number };
  copiesInDeck: number;
}

export interface GlobalCardBase {
  id: string;
  name: string;
  image: string;
  text: string;
  effectType: string;
  effectTrigger?: EffectTrigger;
  effectTarget: string;
  effectValue: Record<string, unknown>;
  effectDuration: EffectDuration;
}

export interface EventGlobalCard extends GlobalCardBase {
  type: "EventoGlobal";
}

export interface ThreatGlobalCard extends GlobalCardBase {
  type: "AmeacaGlobal";
  durationRounds: number;
}

export interface SeasonCard extends GlobalCardBase {
  type: "EstacaoDoAno";
}

export type GlobalDeckCard = EventGlobalCard | ThreatGlobalCard | SeasonCard;

export type AnyCard = AnimalCard | ConstructionCard | ActionCard | ResourceCard | GlobalDeckCard;

export interface CardDatabase {
  animais: AnimalCard[];
  construcoes: ConstructionCard[];
  acoes: ActionCard[];
  recursos: ResourceCard[];
  eventos: EventGlobalCard[];
  ameacas: ThreatGlobalCard[];
  estacoes: SeasonCard[];
}
