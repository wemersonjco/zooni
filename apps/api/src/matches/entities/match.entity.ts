import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Turn } from "./turn.entity";

@Entity("matches")
export class MatchEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  mode: string; // local | ai | ranked | private

  @Column()
  status: string; // waiting | in_progress | finished

  @Column()
  player1Id: string;

  @Column({ type: "varchar", nullable: true })
  player2Id: string | null;

  @Column({ type: "varchar", nullable: true })
  winnerId: string | null;

  @Column({ type: "varchar", nullable: true })
  aiDifficulty: string | null;

  /** Snapshot serializável completo (MatchSnapshot do @zooni/engine) — permite replay total. */
  @Column({ type: "jsonb" })
  state: Record<string, unknown>;

  @OneToMany(() => Turn, (t) => t.match, { cascade: true })
  turns: Turn[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
