import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { MatchEntity } from "./match.entity";
import { ActionEntity } from "./action.entity";

@Entity("turns")
export class Turn {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => MatchEntity, (m) => m.turns, { onDelete: "CASCADE" })
  match: MatchEntity;

  @Column()
  matchId: string;

  @Column()
  turnNumber: number;

  @Column()
  activePlayerId: string;

  @OneToMany(() => ActionEntity, (a) => a.turn, { cascade: true })
  actions: ActionEntity[];
}
