import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Rank } from "./entities/rank.entity";

const K_FACTOR = 32;

@Injectable()
export class RankService {
  constructor(@InjectRepository(Rank) private repo: Repository<Rank>) {}

  leaderboard() {
    return this.repo.find({ order: { elo: "DESC" }, take: 100 });
  }

  async findByPlayer(playerId: string) {
    return this.repo.findOne({ where: { playerId } });
  }

  /** Atualização de Elo pós-partida ranqueada (fórmula padrão). */
  async recordResult(winnerId: string, loserId: string) {
    const winner = await this.repo.findOne({ where: { playerId: winnerId } });
    const loser = await this.repo.findOne({ where: { playerId: loserId } });
    if (!winner || !loser) return;
    const expectedWinner = 1 / (1 + 10 ** ((loser.elo - winner.elo) / 400));
    const expectedLoser = 1 - expectedWinner;
    winner.elo = Math.round(winner.elo + K_FACTOR * (1 - expectedWinner));
    loser.elo = Math.round(loser.elo + K_FACTOR * (0 - expectedLoser));
    winner.wins += 1;
    loser.losses += 1;
    await this.repo.save([winner, loser]);
  }
}
