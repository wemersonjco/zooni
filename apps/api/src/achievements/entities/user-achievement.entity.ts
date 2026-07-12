import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("user_achievements")
export class UserAchievement {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  userId: string;

  @Column()
  achievementId: string;

  @CreateDateColumn()
  unlockedAt: Date;
}
