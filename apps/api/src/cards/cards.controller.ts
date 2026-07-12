import { Controller, Get, Query } from "@nestjs/common";
import { CardsService } from "./cards.service";

@Controller("cards")
export class CardsController {
  constructor(private cards: CardsService) {}

  @Get()
  findAll(@Query("type") type?: string) {
    return type ? this.cards.findByType(type) : this.cards.findAll();
  }
}
