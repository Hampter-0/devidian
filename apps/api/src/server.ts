import { fastify } from "fastify";
import type { Env } from "./config/env.js";
import { createLoggerOptions } from "./config/logger.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import { registerWebApp } from "./plugins/web-app.js";
import type { Services } from "./services.js";

export async function buildServer(env: Env, services: Services) {
  const app = fastify({ logger: createLoggerOptions(env) });

  registerHealthRoutes(app, services.health);

  if (env.WEB_DIST_DIR) {
    await registerWebApp(app, env.WEB_DIST_DIR);
  }

  return app;
}
