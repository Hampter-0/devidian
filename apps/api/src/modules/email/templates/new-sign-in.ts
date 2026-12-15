import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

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
    paragraph(details.map(escapeHtml).join("<br>")),
    paragraph(warning),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nYour account was just used to sign in from a browser we haven't seen before.\n\n${details.join("\n")}\n\n${warning}\n`,
  };
}
