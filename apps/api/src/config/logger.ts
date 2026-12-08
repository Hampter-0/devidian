import type { FastifyServerOptions } from "fastify";
import type { Env } from "./env.js";

export function createLoggerOptions(env: Env): FastifyServerOptions["logger"] {
  if (env.NODE_ENV === "development") {
    return {
      level: env.LOG_LEVEL,
      transport: {
        target: "pino-pretty",
        options: { translateTime: "HH:MM:ss", ignore: "pid,hostname" },
      },
    };
  }

  return { level: env.LOG_LEVEL };
}
