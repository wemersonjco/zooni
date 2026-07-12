import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { DecksService } from "./decks.service";
import { SaveDeckDto } from "./dto/save-deck.dto";

@Controller("decks")
@UseGuards(JwtAuthGuard)
export class DecksController {
  constructor(private decks: DecksService) {}

  @Get()
  findMine(@Req() req: any) {
    return this.decks.findMine(req.user.userId);
  }

  @Get(":id")
  findOne(@Param("id") id: string, @Req() req: any) {
    return this.decks.findOne(id, req.user.userId);
  }

  @Post()
  create(@Body() dto: SaveDeckDto, @Req() req: any) {
    return this.decks.create(req.user.userId, dto);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() dto: SaveDeckDto, @Req() req: any) {
    return this.decks.update(id, req.user.userId, dto);
  }

  @Delete(":id")
  remove(@Param("id") id: string, @Req() req: any) {
    return this.decks.remove(id, req.user.userId);
  }
}
