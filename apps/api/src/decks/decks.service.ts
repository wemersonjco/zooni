import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Deck } from "./entities/deck.entity";
import { DeckCard } from "./entities/deck-card.entity";
import { SaveDeckDto } from "./dto/save-deck.dto";
import { validateDeckPrincipal } from "@zooni/engine";
import { CardsService } from "../cards/cards.service";

@Injectable()
export class DecksService {
  constructor(
    @InjectRepository(Deck) private decks: Repository<Deck>,
    @InjectRepository(DeckCard) private deckCards: Repository<DeckCard>,
    private cardsService: CardsService,
  ) {}

  async findMine(ownerId: string) {
    return this.decks.find({ where: { ownerId }, relations: ["cards"] });
  }

  async findOne(id: string, ownerId: string) {
    const deck = await this.decks.findOne({ where: { id, ownerId }, relations: ["cards"] });
    if (!deck) throw new NotFoundException("Deck não encontrado.");
    return deck;
  }

  async create(ownerId: string, dto: SaveDeckDto) {
    const validation = validateDeckPrincipal(dto.cardIds, this.cardsService.catalog);
    const deck = await this.decks.save(this.decks.create({ ownerId, name: dto.name, isValid: validation.valid }));
    const counts = new Map<string, number>();
    for (const id of dto.cardIds) counts.set(id, (counts.get(id) ?? 0) + 1);
    await this.deckCards.save(
      [...counts.entries()].map(([cardId, quantity]) => this.deckCards.create({ deckId: deck.id, cardId, quantity })),
    );
    return { ...deck, validation };
  }

  async update(id: string, ownerId: string, dto: SaveDeckDto) {
    await this.findOne(id, ownerId); // garante posse
    const validation = validateDeckPrincipal(dto.cardIds, this.cardsService.catalog);
    await this.deckCards.delete({ deckId: id });
    const counts = new Map<string, number>();
    for (const cid of dto.cardIds) counts.set(cid, (counts.get(cid) ?? 0) + 1);
    await this.deckCards.save(
      [...counts.entries()].map(([cardId, quantity]) => this.deckCards.create({ deckId: id, cardId, quantity })),
    );
    await this.decks.update(id, { name: dto.name, isValid: validation.valid });
    return { ...(await this.findOne(id, ownerId)), validation };
  }

  async remove(id: string, ownerId: string) {
    await this.findOne(id, ownerId);
    await this.decks.delete(id);
    return { success: true };
  }

  /** Expande um Deck (com quantidades) numa lista simples de IDs (para o motor / criação de partida). */
  async expandToCardIdList(id: string, ownerId: string): Promise<string[]> {
    const deck = await this.findOne(id, ownerId);
    const list: string[] = [];
    for (const dc of deck.cards) for (let i = 0; i < dc.quantity; i++) list.push(dc.cardId);
    return list;
  }
}
