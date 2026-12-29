import { DEFAULT_ACCENT } from "@devidian/shared";
import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, heading, paragraph, renderLayout, subcopy, type EmailBrand } from "./layout.js";

interface ConfirmNewEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  url: string;
  expiresInMinutes: number;
}

export function confirmNewEmail({
  brand,
  to,
  name,
  url,
  expiresInMinutes,
}: ConfirmNewEmail): Email {
  const subject = `Confirm your new ${brand.name} email`;
  const intro = `Confirm that you want to use ${escapeHtml(to)} for your account.`;
  const expiry = `This link expires in ${String(expiresInMinutes)} minutes. Until then, your old email keeps working.`;
  const body = [
    heading(`Hi ${name},`),
    paragraph(intro),
    button("Confirm email", url),
    paragraph(expiry),
    subcopy(
      `If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(url)}" style="color:${DEFAULT_ACCENT};">${escapeHtml(url)}</a>`,
    ),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nConfirm that you want to use ${to} for your account:\n${url}\n\n${expiry}\n`,
  };
}
