import type { Email } from "../mailer.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface PasskeyEmail {
  brand: EmailBrand;
  to: string;
  name: string;
}

function passkeyEmail({ brand, to, name }: PasskeyEmail, subject: string, texts: string[]): Email {
  const body = [heading(`Hi ${name},`), ...texts.map(paragraph)].join("\n");
  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\n${texts.join("\n")}\n`,
  };
}

export const passkeyAddedEmail = (email: PasskeyEmail) =>
  passkeyEmail(email, `A passkey was added to your ${email.brand.name} account`, [
    "You can now sign in with it instead of your password.",
    "If this wasn't you, remove it under Settings, change your password and tell your workspace admin.",
  ]);

export const passkeyRemovedEmail = (email: PasskeyEmail) =>
  passkeyEmail(email, `A passkey was removed from your ${email.brand.name} account`, [
    "It can no longer be used to sign in.",
    "If this wasn't you, change your password and tell your workspace admin.",
  ]);
