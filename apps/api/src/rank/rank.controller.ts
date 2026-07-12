import { Controller, Get } from "@nestjs/common";
import { RankService } from "./rank.service";

@Controller("rank")
export class RankController {
  constructor(private rank: RankService) {}

  @Get("leaderboard")
  leaderboard() {
    return this.rank.leaderboard();
  }
}
