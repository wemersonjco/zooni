import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { User } from "../users/entities/user.entity";
import { Rank } from "../rank/entities/rank.entity";
import { PlayerCollection } from "../collection/entities/player-collection.entity";
import { CardEntity } from "../cards/entities/card.entity";
import { env } from "../config/env";

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Rank, PlayerCollection, CardEntity]),
    PassportModule,
    JwtModule.register({ secret: env.jwtSecret, signOptions: { expiresIn: env.jwtExpiresIn } }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [JwtModule],
})
export class AuthModule {}
