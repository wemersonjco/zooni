import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { MatchEntity } from "./entities/match.entity";
import { CreateMatchDto } from "./dto/create-match.dto";
import { MatchSessionService } from "../game/match-session.service";
import { DecksService } from "../decks/decks.service";
import { UsersService } from "../users/users.service";

@Injectable()
export class MatchesService {
  constructor(
    @InjectRepository(MatchEntity) private repo: Repository<MatchEntity>,
    private sessions: MatchSessionService,
    private decks: DecksService,
    private users: UsersService,
  ) {}

  async create(userId: string, dto: CreateMatchDto) {
    const user = await this.users.findById(userId);
    const deckCardIds = await this.decks.expandToCardIdList(dto.deckId, userId);

    const match = await this.sessions.createMatch({
      mode: dto.mode,
      player1Id: userId,
      player1Name: user.username,
      player1DeckCardIds: deckCardIds,
      aiDifficulty: dto.aiDifficulty,
      // "local": o mesmo usuário controla os dois lados no mesmo dispositivo (hot-seat);
      // "ranked"/"private": aguardam um segundo jogador entrar via lobby (fase 2 de infra completa).
      player2Id: dto.mode === "local" ? userId : undefined,
      player2DeckCardIds: dto.mode === "local" ? deckCardIds : undefined,
    });

    return match.state;
  }

  async findMine(userId: string) {
    return this.repo.find({
      where: [{ player1Id: userId }, { player2Id: userId }],
      order: { createdAt: "DESC" },
      select: ["id", "mode", "status", "player1Id", "player2Id", "winnerId", "aiDifficulty", "createdAt", "updatedAt"],
    });
  }

  async findOne(id: string) {
    const match = await this.repo.findOne({ where: { id } });
    if (!match) throw new NotFoundException("Partida não encontrada.");
    return match;
  }
}
