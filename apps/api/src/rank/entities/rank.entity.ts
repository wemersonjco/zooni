import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity("rank")
export class Rank {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => User, (u) => u.ranks, { onDelete: "CASCADE" })
  player: User;

  @Column()
  playerId: string;

  @Column({ default: 1000 })
  elo: number;

  @Column({ default: 0 })
  wins: number;

  @Column({ default: 0 })
  losses: number;

  @Column({ default: "Bronze" })
  tier: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
