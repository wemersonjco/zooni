import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Deck } from "./deck.entity";

@Entity("deck_cards")
export class DeckCard {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Deck, (d) => d.cards, { onDelete: "CASCADE" })
  deck: Deck;

  @Column()
  deckId: string;

  @Column()
  cardId: string;

  @Column({ default: 1 })
  quantity: number;
}
