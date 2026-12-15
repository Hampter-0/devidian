import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface EmailChangeRequested {
  brand: EmailBrand;
  to: string;
  name: string;
  newEmail: string;
}

// Goes to the old address, so the owner notices if someone else is taking over the account.
export function emailChangeRequested({ brand, to, name, newEmail }: EmailChangeRequested): Email {
  const subject = `Your ${brand.name} email is being changed`;
  const warning =
    "If this wasn't you, change your password and tell your workspace admin right away.";
  const body = [
    heading(`Hi ${name},`),
    paragraph(`Someone asked to change the email of your account to ${escapeHtml(newEmail)}.`),
    paragraph("Nothing changes until the new address is confirmed."),
    paragraph(warning),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nSomeone asked to change the email of your account to ${newEmail}.\nNothing changes until the new address is confirmed.\n${warning}\n`,
  };
}
