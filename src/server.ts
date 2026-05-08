import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { redis } from "./config/redis";
import { logger } from "./utils/logger";

async function bootstrap() {
  await prisma.$connect();
  if (redis) await redis.connect().catch((error) => logger.warn({ error }, "Redis unavailable; continuing without cache"));

  const app = createApp();
  app.listen(env.PORT, () => logger.info(`Maison Artisan API listening on ${env.PORT}`));
}

bootstrap().catch((error) => {
  logger.fatal(error);
  process.exit(1);
});
