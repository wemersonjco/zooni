import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { env } from "./config/env";
import { User } from "./users/entities/user.entity";
import { CardEntity } from "./cards/entities/card.entity";
import { Deck } from "./decks/entities/deck.entity";
import { DeckCard } from "./decks/entities/deck-card.entity";
import { MatchEntity } from "./matches/entities/match.entity";
import { Turn } from "./matches/entities/turn.entity";
import { ActionEntity } from "./matches/entities/action.entity";
import { PlayerCollection } from "./collection/entities/player-collection.entity";
import { Rank } from "./rank/entities/rank.entity";
import { Achievement } from "./achievements/entities/achievement.entity";
import { UserAchievement } from "./achievements/entities/user-achievement.entity";

import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { CardsModule } from "./cards/cards.module";
import { DecksModule } from "./decks/decks.module";
import { MatchesModule } from "./matches/matches.module";
import { GameModule } from "./game/game.module";
import { CollectionModule } from "./collection/collection.module";
import { RankModule } from "./rank/rank.module";
import { AchievementsModule } from "./achievements/achievements.module";

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: "postgres",
      ...(env.db.url
        ? { url: env.db.url }
        : { host: env.db.host, port: env.db.port, username: env.db.username, password: env.db.password, database: env.db.database }),
      ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
      entities: [User, CardEntity, Deck, DeckCard, MatchEntity, Turn, ActionEntity, PlayerCollection, Rank, Achievement, UserAchievement],
      // Em produção, prefira migrations (src/migrations) a synchronize.
      // Mantido "true" apenas para acelerar o setup local via Docker Compose.
      synchronize: process.env.DB_SYNCHRONIZE !== "false",
    }),
    AuthModule,
    UsersModule,
    CardsModule,
    DecksModule,
    GameModule,
    MatchesModule,
    CollectionModule,
    RankModule,
    AchievementsModule,
  ],
})
export class AppModule {}
