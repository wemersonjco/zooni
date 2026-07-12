import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AppModule } from "../app.module";
import { Achievement } from "../achievements/entities/achievement.entity";

const ACHIEVEMENTS: Partial<Achievement>[] = [
  { id: "primeira-vitoria", name: "Primeira Vitória", description: "Vença sua primeira partida.", icon: "🏆" },
  { id: "guardiao-da-reserva", name: "Guardião da Reserva", description: "Termine uma partida com Defesa no máximo (8).", icon: "🛡️" },
  { id: "colecionador", name: "Colecionador", description: "Possua todas as cartas de Animal do catálogo.", icon: "🃏" },
  { id: "sobrevivente", name: "Sobrevivente", description: "Vença uma partida com 1 ou menos ponto de Vida restante.", icon: "❤️" },
  { id: "mestre-das-estacoes", name: "Mestre das Estações", description: "Vivencie as 4 Estações do Ano em uma única partida.", icon: "🍂" },
];

async function run() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const repo = app.get<Repository<Achievement>>(getRepositoryToken(Achievement));
  await repo.upsert(ACHIEVEMENTS as Achievement[], ["id"]);
  // eslint-disable-next-line no-console
  console.log(`Seed concluído: ${ACHIEVEMENTS.length} conquistas.`);
  await app.close();
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
