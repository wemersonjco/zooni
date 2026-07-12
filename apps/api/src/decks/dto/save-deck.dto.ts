import { IsArray, IsString, ArrayMinSize } from "class-validator";

export class SaveDeckDto {
  @IsString()
  name: string;

  /** Lista de IDs de carta (Animal/Construção), repetidos conforme quantidade — 40 no total. */
  @IsArray()
  @ArrayMinSize(1)
  cardIds: string[];
}
