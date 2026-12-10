import type { FastifyBaseLogger } from "fastify";
import { pino, type LoggerOptions } from "pino";
import type { Env } from "./env.js";

function loggerOptions(env: Env): LoggerOptions {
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

// Created before the server so services (like the mailer) can log too.
export function createLogger(env: Env): FastifyBaseLogger {
  return pino(loggerOptions(env));
}

export type Logger = FastifyBaseLogger;
