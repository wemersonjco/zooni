import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as path from "path";
import { CardEntity } from "./entities/card.entity";
import { Catalog, loadCardDatabase } from "@zooni/engine";
import { env } from "../config/env";

@Injectable()
export class CardsService implements OnModuleInit {
  catalog: Catalog;

  constructor(@InjectRepository(CardEntity) private repo: Repository<CardEntity>) {
    const dir = path.resolve(__dirname, env.cardsDataDir);
    this.catalog = new Catalog(loadCardDatabase(dir));
  }

  /** Sincroniza o catálogo (fonte de verdade: data/cards/*.json) com a tabela `cards`. */
  async onModuleInit() {
    await this.syncCatalogToDb();
  }

  async syncCatalogToDb(): Promise<void> {
    const rows: Partial<CardEntity>[] = [];
    for (const c of this.catalog.animais.values()) rows.push({ id: c.id, name: c.name, type: c.type, rarity: c.rarity, image: c.image, data: c as any });
    for (const c of this.catalog.construcoes.values()) rows.push({ id: c.id, name: c.name, type: c.type, rarity: null, image: c.image, data: c as any });
    for (const c of this.catalog.acoes.values()) rows.push({ id: c.id, name: c.name, type: c.type, rarity: null, image: c.image, data: c as any });
    for (const c of this.catalog.recursos.values()) rows.push({ id: c.id, name: c.name, type: c.type, rarity: null, image: c.image, data: c as any });
    for (const c of this.catalog.globalCards.values()) rows.push({ id: c.id, name: c.name, type: c.type, rarity: null, image: c.image, data: c as any });
    if (rows.length === 0) return;
    await this.repo.upsert(rows as any, ["id"]);
  }

  findAll() {
    return this.repo.find();
  }

  findByType(type: string) {
    return this.repo.find({ where: { type } });
  }
}
