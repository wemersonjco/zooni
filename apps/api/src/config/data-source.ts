import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./env";
import { User } from "../users/entities/user.entity";
import { CardEntity } from "../cards/entities/card.entity";
import { Deck } from "../decks/entities/deck.entity";
import { DeckCard } from "../decks/entities/deck-card.entity";
import { MatchEntity } from "../matches/entities/match.entity";
import { Turn } from "../matches/entities/turn.entity";
import { ActionEntity } from "../matches/entities/action.entity";
import { PlayerCollection } from "../collection/entities/player-collection.entity";
import { Rank } from "../rank/entities/rank.entity";
import { Achievement } from "../achievements/entities/achievement.entity";
import { UserAchievement } from "../achievements/entities/user-achievement.entity";

export const AppDataSource = new DataSource({
  type: "postgres",
  ...(env.db.url
    ? { url: env.db.url }
    : { host: env.db.host, port: env.db.port, username: env.db.username, password: env.db.password, database: env.db.database }),
  ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
  entities: [User, CardEntity, Deck, DeckCard, MatchEntity, Turn, ActionEntity, PlayerCollection, Rank, Achievement, UserAchievement],
  migrations: ["src/migrations/*.ts"],
  synchronize: false,
});
