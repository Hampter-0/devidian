import type { Email } from "../mailer.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface TwoFactorDisabledEmail {
  brand: EmailBrand;
  to: string;
  name: string;
}

export function twoFactorDisabledEmail({ brand, to, name }: TwoFactorDisabledEmail): Email {
  const subject = `Two-step verification is off for your ${brand.name} account`;
  const warning =
    "If this wasn't you, change your password, turn it back on and tell your workspace admin.";
  const body = [
    heading(`Hi ${name},`),
    paragraph(
      "Two-step verification was just turned off. Signing in now only needs your password.",
    ),
    paragraph(warning),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nTwo-step verification was just turned off. Signing in now only needs your password.\n${warning}\n`,
  };
}
