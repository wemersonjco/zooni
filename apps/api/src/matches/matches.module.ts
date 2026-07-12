import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MatchEntity } from "./entities/match.entity";
import { Turn } from "./entities/turn.entity";
import { ActionEntity } from "./entities/action.entity";
import { MatchesService } from "./matches.service";
import { MatchesController } from "./matches.controller";
import { GameModule } from "../game/game.module";
import { DecksModule } from "../decks/decks.module";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [TypeOrmModule.forFeature([MatchEntity, Turn, ActionEntity]), GameModule, DecksModule, UsersModule],
  providers: [MatchesService],
  controllers: [MatchesController],
})
export class MatchesModule {}
