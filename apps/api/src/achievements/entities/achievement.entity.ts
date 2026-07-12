import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity("achievements")
export class Achievement {
  @PrimaryColumn()
  id: string;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column({ type: "varchar", nullable: true })
  icon: string | null;
}
