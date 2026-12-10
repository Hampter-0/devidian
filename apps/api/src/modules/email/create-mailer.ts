import { APP_NAME } from "@devidian/shared";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import { createLogMailer, createSmtpMailer, type Mailer } from "./mailer.js";

function defaultFrom(appUrl: string) {
  return `${APP_NAME} <noreply@${new URL(appUrl).hostname}>`;
}

export function createMailer(env: Env, logger: Logger): Mailer {
  if (!env.SMTP_HOST) {
    return createLogMailer(logger, env.NODE_ENV !== "production");
  }
  const settings = {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
  };
  return createSmtpMailer(settings, env.MAIL_FROM ?? defaultFrom(env.APP_URL));
}
