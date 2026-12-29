import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

interface ApiTokenCreatedEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  tokenName: string;
}

export function apiTokenCreatedEmail({ brand, to, name, tokenName }: ApiTokenCreatedEmail): Email {
  const subject = `New API token for your ${brand.name} account`;
  const made = `The token "${tokenName}" was just made. Whoever has it can work with your projects, tasks and notes.`;
  const warning =
    "If this wasn't you, delete it under Settings > Integrations and change your password.";
  const body = [heading(`Hi ${name},`), paragraph(escapeHtml(made)), paragraph(warning)].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\n${made}\n${warning}\n`,
  };
}
