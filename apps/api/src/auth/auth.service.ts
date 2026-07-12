import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcryptjs";
import { JwtService } from "@nestjs/jwt";
import { User } from "../users/entities/user.entity";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { Rank } from "../rank/entities/rank.entity";
import { PlayerCollection } from "../collection/entities/player-collection.entity";
import { CardEntity } from "../cards/entities/card.entity";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Rank) private ranks: Repository<Rank>,
    @InjectRepository(PlayerCollection) private collection: Repository<PlayerCollection>,
    @InjectRepository(CardEntity) private cards: Repository<CardEntity>,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.users.findOne({ where: [{ email: dto.email }, { username: dto.username }] });
    if (existing) throw new ConflictException("E-mail ou nome de usuário já cadastrado.");

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.save(this.users.create({ email: dto.email, username: dto.username, passwordHash }));
    await this.ranks.save(this.ranks.create({ playerId: user.id }));

    // Coleção inicial: todas as cartas de Animal do catálogo (não há economia de
    // abertura de pacotes especificada nas regras fornecidas — ver docs/RULES_NOTES.md).
    const animalCards = await this.cards.find({ where: { type: "Animal" } });
    if (animalCards.length > 0) {
      await this.collection.save(
        animalCards.map((c) => this.collection.create({ ownerId: user.id, cardId: c.id, quantity: 4 })),
      );
    }

    return this.buildToken(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException("Credenciais inválidas.");
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException("Credenciais inválidas.");
    return this.buildToken(user);
  }

  private buildToken(user: User) {
    const payload = { sub: user.id, email: user.email, username: user.username };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id: user.id, email: user.email, username: user.username, avatarUrl: user.avatarUrl },
    };
  }
}
