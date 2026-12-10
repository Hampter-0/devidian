import type { Email, Mailer } from "../modules/email/mailer.js";

export function createTestMailer() {
  const sent: Email[] = [];
  const mailer: Mailer = {
    send: (email) => {
      sent.push(email);
      return Promise.resolve();
    },
  };
  return { mailer, sent };
}
