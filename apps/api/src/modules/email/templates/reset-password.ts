import { DEFAULT_ACCENT } from "@devidian/shared";
import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, heading, paragraph, renderLayout, subcopy, type EmailBrand } from "./layout.js";

interface ResetPasswordEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  url: string;
  expiresInMinutes: number;
}

export function resetPasswordEmail({
  brand,
  to,
  name,
  url,
  expiresInMinutes,
}: ResetPasswordEmail): Email {
  const subject = `Reset your ${brand.name} password`;
  const expiry = `This link expires in ${String(expiresInMinutes)} minutes.`;
  const ignore =
    "If you didn't ask for this, you can ignore this email. Your password stays the same.";
  const body = [
    heading(`Hi ${name},`),
    paragraph("We received a request to reset the password for your account."),
    button("Reset password", url),
    paragraph(`${expiry} ${ignore}`),
    subcopy(
      `If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(url)}" style="color:${DEFAULT_ACCENT};">${escapeHtml(url)}</a>`,
    ),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nReset your password with this link:\n${url}\n\n${expiry}\n${ignore}\n`,
  };
}
