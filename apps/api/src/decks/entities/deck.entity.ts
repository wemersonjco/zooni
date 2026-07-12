import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";
import { DeckCard } from "./deck-card.entity";

@Entity("decks")
export class Deck {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => User, (u) => u.decks, { onDelete: "CASCADE" })
  owner: User;

  @Column()
  ownerId: string;

  @Column()
  name: string;

  @Column({ default: false })
  isValid: boolean;

  @OneToMany(() => DeckCard, (dc) => dc.deck, { cascade: true })
  cards: DeckCard[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
