import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Achievement } from "./entities/achievement.entity";
import { UserAchievement } from "./entities/user-achievement.entity";

@Injectable()
export class AchievementsService {
  constructor(
    @InjectRepository(Achievement) private repo: Repository<Achievement>,
    @InjectRepository(UserAchievement) private userRepo: Repository<UserAchievement>,
  ) {}

  findAll() {
    return this.repo.find();
  }

  findMine(userId: string) {
    return this.userRepo.find({ where: { userId } });
  }
}
