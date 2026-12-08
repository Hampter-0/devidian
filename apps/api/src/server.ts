import { fastify } from "fastify";
import type { Env } from "./config/env.js";
import { createLoggerOptions } from "./config/logger.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";

export function buildServer(env: Env) {
  const app = fastify({ logger: createLoggerOptions(env) });

  registerHealthRoutes(app);

  return app;
}
