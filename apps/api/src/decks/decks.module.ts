import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Deck } from "./entities/deck.entity";
import { DeckCard } from "./entities/deck-card.entity";
import { DecksService } from "./decks.service";
import { DecksController } from "./decks.controller";
import { CardsModule } from "../cards/cards.module";

@Module({
  imports: [TypeOrmModule.forFeature([Deck, DeckCard]), CardsModule],
  providers: [DecksService],
  controllers: [DecksController],
  exports: [DecksService],
})
export class DecksModule {}
