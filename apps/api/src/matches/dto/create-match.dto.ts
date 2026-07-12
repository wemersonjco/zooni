import { IsIn, IsOptional, IsString } from "class-validator";

export class CreateMatchDto {
  @IsIn(["local", "ai", "ranked", "private"])
  mode: "local" | "ai" | "ranked" | "private";

  @IsString()
  deckId: string;

  @IsOptional()
  @IsIn(["Facil", "Medio", "Dificil"])
  aiDifficulty?: "Facil" | "Medio" | "Dificil";

  @IsOptional()
  @IsString()
  opponentDeckId?: string;
}
