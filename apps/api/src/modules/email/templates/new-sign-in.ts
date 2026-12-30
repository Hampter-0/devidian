import type { Email } from "../mailer.js";
import { facts, heading, paragraph, createEmail, type EmailBrand } from "./layout.js";

interface NewSignInEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  device: string;
  ipAddress: string | null;
  when: string;
}

export function newSignInEmail({
  brand,
  to,
  name,
  device,
  ipAddress,
  when,
}: NewSignInEmail): Email {
  const subject = `New sign-in to your ${brand.name} account`;
  const details = [`Device: ${device}`, `When: ${when}`];
  if (ipAddress) {
    details.push(`IP address: ${ipAddress}`);
  }
  const warning =
    "If this wasn't you, change your password and sign out that session in Settings → Account.";
  const body = [
    heading(`Hi ${name},`),
    paragraph("Your account was just used to sign in from a browser we haven't seen before."),
    facts(details),
    paragraph(warning),
  ].join("\n");

  return createEmail({
    brand,
    to,
    subject,
    body,
    text: `Hi ${name},\n\nYour account was just used to sign in from a browser we haven't seen before.\n\n${details.join("\n")}\n\n${warning}\n`,
  });
}
