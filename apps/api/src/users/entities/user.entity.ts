import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Deck } from "../../decks/entities/deck.entity";
import { PlayerCollection } from "../../collection/entities/player-collection.entity";
import { Rank } from "../../rank/entities/rank.entity";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true })
  username: string;

  @Column()
  passwordHash: string;

  @Column({ type: "varchar", nullable: true })
  avatarUrl: string | null;

  @OneToMany(() => Deck, (deck) => deck.owner)
  decks: Deck[];

  @OneToMany(() => PlayerCollection, (c) => c.owner)
  collection: PlayerCollection[];

  @OneToMany(() => Rank, (r) => r.player)
  ranks: Rank[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
