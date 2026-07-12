import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CollectionService } from "./collection.service";

@Controller("collection")
@UseGuards(JwtAuthGuard)
export class CollectionController {
  constructor(private collection: CollectionService) {}

  @Get()
  findMine(@Req() req: any) {
    return this.collection.findMine(req.user.userId);
  }
}
