import { fastify } from "fastify";
import type { Env } from "./config/env.js";
import { createLoggerOptions } from "./config/logger.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import type { Services } from "./services.js";

export function buildServer(env: Env, services: Services) {
  const app = fastify({ logger: createLoggerOptions(env) });

  registerHealthRoutes(app, services.health);

  return app;
}
