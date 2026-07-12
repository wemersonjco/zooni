import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PlayerCollection } from "./entities/player-collection.entity";

@Injectable()
export class CollectionService {
  constructor(@InjectRepository(PlayerCollection) private repo: Repository<PlayerCollection>) {}

  findMine(ownerId: string) {
    return this.repo.find({ where: { ownerId } });
  }
}
