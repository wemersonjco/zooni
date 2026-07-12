import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AchievementsService } from "./achievements.service";

@Controller("achievements")
export class AchievementsController {
  constructor(private achievements: AchievementsService) {}

  @Get()
  findAll() {
    return this.achievements.findAll();
  }

  @Get("mine")
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: any) {
    return this.achievements.findMine(req.user.userId);
  }
}
