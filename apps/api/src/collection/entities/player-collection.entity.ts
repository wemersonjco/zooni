import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity("player_collection")
export class PlayerCollection {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => User, (u) => u.collection, { onDelete: "CASCADE" })
  owner: User;

  @Column()
  ownerId: string;

  @Column()
  cardId: string;

  @Column({ default: 1 })
  quantity: number;
}
