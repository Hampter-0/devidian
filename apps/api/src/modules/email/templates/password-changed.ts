import type { Email } from "../mailer.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface PasswordChangedEmail {
  brand: EmailBrand;
  to: string;
  name: string;
}

export function passwordChangedEmail({ brand, to, name }: PasswordChangedEmail): Email {
  const subject = `Your ${brand.name} password was changed`;
  const warning =
    "If this wasn't you, reset your password from the sign-in page and tell your workspace admin right away.";
  const body = [
    heading(`Hi ${name},`),
    paragraph("The password for your account was just changed."),
    paragraph(warning),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nThe password for your account was just changed.\n${warning}\n`,
  };
}
