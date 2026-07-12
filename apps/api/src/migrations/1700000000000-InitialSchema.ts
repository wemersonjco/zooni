import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Migração inicial — cria todas as tabelas exigidas: Users, Cards, Decks,
 * DeckCards, Matches, Turns, Actions, PlayerCollection, Rank, Achievements
 * (+ UserAchievements, tabela de junção).
 */
export class InitialSchema1700000000000 implements MigrationInterface {
  name = "InitialSchema1700000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" varchar NOT NULL UNIQUE,
        "username" varchar NOT NULL UNIQUE,
        "passwordHash" varchar NOT NULL,
        "avatarUrl" varchar,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "cards" (
        "id" varchar PRIMARY KEY,
        "name" varchar NOT NULL,
        "type" varchar NOT NULL,
        "rarity" varchar,
        "image" varchar,
        "data" jsonb NOT NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "decks" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "ownerId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar NOT NULL,
        "isValid" boolean NOT NULL DEFAULT false,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "deck_cards" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "deckId" uuid NOT NULL REFERENCES "decks"("id") ON DELETE CASCADE,
        "cardId" varchar NOT NULL,
        "quantity" integer NOT NULL DEFAULT 1
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "matches" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "mode" varchar NOT NULL,
        "status" varchar NOT NULL,
        "player1Id" uuid NOT NULL,
        "player2Id" uuid,
        "winnerId" uuid,
        "aiDifficulty" varchar,
        "state" jsonb NOT NULL,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "turns" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "matchId" uuid NOT NULL REFERENCES "matches"("id") ON DELETE CASCADE,
        "turnNumber" integer NOT NULL,
        "activePlayerId" uuid NOT NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "actions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "turnId" uuid NOT NULL REFERENCES "turns"("id") ON DELETE CASCADE,
        "playerId" uuid NOT NULL,
        "type" varchar NOT NULL,
        "payload" jsonb NOT NULL,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "player_collection" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "ownerId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "cardId" varchar NOT NULL,
        "quantity" integer NOT NULL DEFAULT 1
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "rank" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "playerId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "elo" integer NOT NULL DEFAULT 1000,
        "wins" integer NOT NULL DEFAULT 0,
        "losses" integer NOT NULL DEFAULT 0,
        "tier" varchar NOT NULL DEFAULT 'Bronze',
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "achievements" (
        "id" varchar PRIMARY KEY,
        "name" varchar NOT NULL,
        "description" varchar NOT NULL,
        "icon" varchar
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "user_achievements" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "achievementId" varchar NOT NULL REFERENCES "achievements"("id") ON DELETE CASCADE,
        "unlockedAt" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`CREATE INDEX "idx_deck_cards_deck" ON "deck_cards" ("deckId")`);
    await queryRunner.query(`CREATE INDEX "idx_turns_match" ON "turns" ("matchId")`);
    await queryRunner.query(`CREATE INDEX "idx_actions_turn" ON "actions" ("turnId")`);
    await queryRunner.query(`CREATE INDEX "idx_matches_player1" ON "matches" ("player1Id")`);
    await queryRunner.query(`CREATE INDEX "idx_matches_player2" ON "matches" ("player2Id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "user_achievements"`);
    await queryRunner.query(`DROP TABLE "achievements"`);
    await queryRunner.query(`DROP TABLE "rank"`);
    await queryRunner.query(`DROP TABLE "player_collection"`);
    await queryRunner.query(`DROP TABLE "actions"`);
    await queryRunner.query(`DROP TABLE "turns"`);
    await queryRunner.query(`DROP TABLE "matches"`);
    await queryRunner.query(`DROP TABLE "deck_cards"`);
    await queryRunner.query(`DROP TABLE "decks"`);
    await queryRunner.query(`DROP TABLE "cards"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
