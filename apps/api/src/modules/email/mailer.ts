import { createTransport, type SendMailOptions } from "nodemailer";
import type { Logger } from "../../config/logger.js";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  attachments?: SendMailOptions["attachments"];
  // An invitation, or what became of one.
  calendar?: { method: "REQUEST" | "CANCEL"; content: string };
}

export interface Mailer {
  send: (email: Email) => Promise<void>;
}

export interface SmtpSettings {
  host: string;
  port: number;
  secure?: boolean;
  user?: string;
  password?: string;
}

export function smtpTransportOptions({ host, port, secure, user, password }: SmtpSettings) {
  let auth: { user: string; pass: string } | undefined;
  if (user) {
    auth = { user, pass: password ?? "" };
  }
  return { host, port, secure: secure ?? port === 465, auth };
}

export function createSmtpMailer(settings: SmtpSettings, from: string): Mailer {
  const transport = createTransport(smtpTransportOptions(settings));
  return {
    send: async ({ calendar, ...email }) => {
      await transport.sendMail({ from, ...email, icalEvent: calendar });
    },
  };
}

// Without SMTP nothing can be delivered; in development the text is logged so links still work.
export function createLogMailer(log: Logger, showContent: boolean): Mailer {
  return {
    send: (email) => {
      if (showContent) {
        log.info({ to: email.to }, `Email "${email.subject}" (SMTP not configured)\n${email.text}`);
        return Promise.resolve();
      }
      log.warn({ to: email.to, subject: email.subject }, "SMTP_HOST is not set; email not sent");
      return Promise.resolve();
    },
  };
}
