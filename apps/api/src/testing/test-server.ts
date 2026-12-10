import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createTestDatabase } from "@devidian/db/testing";
import { parseEnv } from "../config/env.js";
import { buildServer } from "../server.js";
import { createLogger } from "../config/logger.js";
import { createServices, type Services } from "../services.js";
import { createTestMailer } from "./test-mailer.js";

export const testEnv = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgres://localhost:5432/devidian",
  AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
});

export async function createTestServer(overrides: Partial<Services> = {}, baseEnv = testEnv) {
  const dataDir = mkdtempSync(join(tmpdir(), "devidian-data-"));
  const env = { ...baseEnv, DATA_DIR: dataDir };
  const database = await createTestDatabase();
  const logger = createLogger(env);
  const { mailer, sent: emails } = createTestMailer();
  const services = { ...createServices(database.db, env, logger, mailer), ...overrides };
  const app = await buildServer(env, services, logger);

  app.addHook("onClose", async () => {
    await database.close();
    rmSync(dataDir, { recursive: true, force: true });
  });

  return { app, services, db: database.db, dataDir, emails };
}
