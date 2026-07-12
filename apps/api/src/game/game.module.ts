import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GameGateway } from "./game.gateway";
import { MatchSessionService } from "./match-session.service";
import { CardsModule } from "../cards/cards.module";
import { MatchEntity } from "../matches/entities/match.entity";
import { Turn } from "../matches/entities/turn.entity";
import { ActionEntity } from "../matches/entities/action.entity";

@Module({
  imports: [TypeOrmModule.forFeature([MatchEntity, Turn, ActionEntity]), CardsModule],
  providers: [GameGateway, MatchSessionService],
  exports: [MatchSessionService],
})
export class GameModule {}
