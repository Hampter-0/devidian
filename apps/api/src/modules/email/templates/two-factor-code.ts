import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { heading, note, paragraph, createEmail, type EmailBrand } from "./layout.js";

interface TwoFactorCodeEmail {
  brand: EmailBrand;
  to: string;
  name: string;
  code: string;
  expiresInMinutes: number;
}

export function twoFactorCodeEmail({
  brand,
  to,
  name,
  code,
  expiresInMinutes,
}: TwoFactorCodeEmail): Email {
  const subject = `Your ${brand.name} sign-in code: ${code}`;
  const expiry = `It expires in ${String(expiresInMinutes)} minutes.`;
  const warning = "If you didn't just sign in, someone knows your password. Change it right away.";
  const body = [
    heading(`Hi ${name},`),
    paragraph("Use this code to finish signing in:"),
    `<p style="margin:0 0 16px;font-size:32px;font-weight:700;letter-spacing:6px;color:#0f172a">${escapeHtml(code)}</p>`,
    note(`${expiry} ${warning}`),
  ].join("\n");

  return createEmail({
    brand,
    to,
    subject,
    body,
    text: `Hi ${name},\n\nYour sign-in code is ${code}\n\n${expiry}\n${warning}\n`,
  });
}
