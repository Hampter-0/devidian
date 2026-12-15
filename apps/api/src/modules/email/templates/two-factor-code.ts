import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { heading, paragraph, renderLayout, type EmailBrand } from "./layout.js";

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
    `<p style="margin:0 0 16px;color:#3d4852;font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;">${escapeHtml(code)}</p>`,
    paragraph(`${expiry} ${warning}`),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `Hi ${name},\n\nYour sign-in code is ${code}\n\n${expiry}\n${warning}\n`,
  };
}
