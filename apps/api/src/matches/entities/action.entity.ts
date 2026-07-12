import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Turn } from "./turn.entity";

@Entity("actions")
export class ActionEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Turn, (t) => t.actions, { onDelete: "CASCADE" })
  turn: Turn;

  @Column()
  turnId: string;

  @Column()
  playerId: string;

  @Column()
  type: string;

  @Column({ type: "jsonb" })
  payload: Record<string, unknown>;

  @CreateDateColumn()
  createdAt: Date;
}
