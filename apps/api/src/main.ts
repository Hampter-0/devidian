import { createDatabase, defaultMigrationsFolder, runMigrations } from "@devidian/db";
import { parseEnv } from "./config/env.js";
import { buildServer } from "./server.js";
import { createServices } from "./services.js";

const env = parseEnv(process.env);
const database = createDatabase(env.DATABASE_URL);
const app = await buildServer(env, createServices(database.db));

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
await runMigrations(database.db, migrationsFolder);

await app.listen({ host: env.HOST, port: env.PORT });
