export const env = {
  port: parseInt(process.env.PORT || "3001", 10),
  jwtSecret: process.env.JWT_SECRET || "zooni-dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  db: {
    // Em produção (Railway/Render), o Postgres costuma ser fornecido como uma
    // única connection string via DATABASE_URL. Se ela existir, prevalece
    // sobre as variáveis separadas (usadas no docker-compose local).
    url: process.env.DATABASE_URL || undefined,
    ssl: process.env.DB_SSL === "true" || !!process.env.DATABASE_URL,
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    username: process.env.DB_USERNAME || "zooni",
    password: process.env.DB_PASSWORD || "zooni",
    database: process.env.DB_NAME || "zooni",
  },
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  cardsDataDir: process.env.CARDS_DATA_DIR || "../../data/cards",
};
