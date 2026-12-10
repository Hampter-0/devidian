import { createTransport } from "nodemailer";
import type { Logger } from "../../config/logger.js";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface Mailer {
  send: (email: Email) => Promise<void>;
}

export function createSmtpMailer(smtpUrl: string, from: string): Mailer {
  const transport = createTransport(smtpUrl);
  return {
    send: async (email) => {
      await transport.sendMail({ from, ...email });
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
      log.warn({ to: email.to, subject: email.subject }, "SMTP_URL is not set; email not sent");
      return Promise.resolve();
    },
  };
}
