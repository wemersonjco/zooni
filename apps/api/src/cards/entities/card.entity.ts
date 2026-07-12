import { Column, Entity, PrimaryColumn } from "typeorm";

/**
 * Cache/índice das cartas do catálogo (fonte real: data/cards/*.json) dentro
 * do banco — usado para referência (FK), buscas filtradas e para a tela de
 * Coleção. O motor de regras NUNCA lê desta tabela; ele lê sempre o JSON
 * diretamente (ver packages/engine/src/catalog.ts). Isso garante que a
 * lógica de jogo permanece desacoplada do banco/infra, como exigido.
 */
@Entity("cards")
export class CardEntity {
  @PrimaryColumn()
  id: string;

  @Column()
  name: string;

  @Column()
  type: string;

  @Column({ type: "varchar", nullable: true })
  rarity: string | null;

  @Column({ type: "varchar", nullable: true })
  image: string | null;

  @Column({ type: "jsonb" })
  data: Record<string, unknown>;
}
