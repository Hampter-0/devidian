import { createDatabase, defaultMigrationsFolder } from "@devidian/db";
import { parseEnv } from "./config/env.js";
import { createLogger } from "./config/logger.js";
import { startDailyTasks } from "./modules/inbox/start-daily-tasks.js";
import { announceSetup } from "./modules/setup/announce-setup.js";
import { buildServer } from "./server.js";
import { createServices } from "./services.js";

const env = parseEnv(process.env);
const database = createDatabase(env.DATABASE_URL);
const logger = createLogger(env);
const services = createServices(database.db, env, logger);
const app = await buildServer(env, services, logger);

app.addHook("onClose", async () => {
  await database.close();
});

async function shutdown(signal: NodeJS.Signals) {
  app.log.info({ signal }, "shutting down");
  await app.close();
  process.exit(0);
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void shutdown(signal);
  });
}

const migrationsFolder = env.MIGRATIONS_DIR ?? defaultMigrationsFolder;
app.log.info({ migrationsFolder }, "running database migrations");
await database.migrate(migrationsFolder);

startDailyTasks(app, services.dailyTasks);

await app.listen({ host: env.HOST, port: env.PORT });
await announceSetup(services.setup, app.log, env.APP_URL);
