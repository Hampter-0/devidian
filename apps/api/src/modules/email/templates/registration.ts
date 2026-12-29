import { DEFAULT_ACCENT, INVITE_TTL_DAYS } from "@devidian/shared";
import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, heading, paragraph, renderLayout, subcopy, type EmailBrand } from "./layout.js";

interface RegistrationEmail {
  brand: EmailBrand;
  to: string;
  url: string;
}

const IGNORE = "If you didn't ask for this, you can ignore this email.";

export function confirmRegistrationEmail({ brand, to, url }: RegistrationEmail): Email {
  const subject = `Finish creating your ${brand.name} account`;
  const intro = `Confirm that this is your email address to join ${brand.name}.`;
  const expiry = `The link expires in ${String(INVITE_TTL_DAYS)} days and works once. ${IGNORE}`;
  const link = `<a href="${escapeHtml(url)}" style="color:${DEFAULT_ACCENT};">${escapeHtml(url)}</a>`;
  const body = [
    heading("Almost there"),
    paragraph(escapeHtml(intro)),
    button("Create my account", url),
    paragraph(expiry),
    subcopy(`If the button doesn't work, copy this link into your browser:<br>${link}`),
  ].join("\n");
  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `${intro}\n\nCreate your account with this link:\n${url}\n\n${expiry}\n`,
  };
}

// So the page itself doesn't tell strangers who has an account.
export function alreadyRegisteredEmail({ brand, to, url }: RegistrationEmail): Email {
  const subject = `You already have a ${brand.name} account`;
  const intro = `Someone tried to create an account at ${brand.name} with this email address, but there is one already.`;
  const help = `You can sign in with it, or choose a new password if you forgot it. ${IGNORE}`;
  const body = [
    heading("You already have an account"),
    paragraph(escapeHtml(intro)),
    button("Sign in", url),
    paragraph(help),
  ].join("\n");
  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `${intro}\n\nSign in here:\n${url}\n\n${help}\n`,
  };
}
