import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { MatchesService } from "./matches.service";
import { CreateMatchDto } from "./dto/create-match.dto";

@Controller("matches")
@UseGuards(JwtAuthGuard)
export class MatchesController {
  constructor(private matches: MatchesService) {}

  @Post()
  create(@Body() dto: CreateMatchDto, @Req() req: any) {
    return this.matches.create(req.user.userId, dto);
  }

  @Get()
  findMine(@Req() req: any) {
    return this.matches.findMine(req.user.userId);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.matches.findOne(id);
  }
}
