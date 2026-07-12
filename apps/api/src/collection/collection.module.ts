import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PlayerCollection } from "./entities/player-collection.entity";
import { CollectionService } from "./collection.service";
import { CollectionController } from "./collection.controller";

@Module({
  imports: [TypeOrmModule.forFeature([PlayerCollection])],
  providers: [CollectionService],
  controllers: [CollectionController],
})
export class CollectionModule {}
