import { APP_NAME } from "@devidian/shared";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import { createLogMailer, createSmtpMailer, type Mailer } from "./mailer.js";

function defaultFrom(appUrl: string) {
  return `${APP_NAME} <noreply@${new URL(appUrl).hostname}>`;
}

export function createMailer(env: Env, logger: Logger): Mailer {
  if (!env.SMTP_URL) {
    return createLogMailer(logger, env.NODE_ENV !== "production");
  }
  return createSmtpMailer(env.SMTP_URL, env.MAIL_FROM ?? defaultFrom(env.APP_URL));
}
