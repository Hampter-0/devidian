import { DEFAULT_ACCENT, INVITE_TTL_DAYS } from "@devidian/shared";
import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, heading, paragraph, renderLayout, subcopy, type EmailBrand } from "./layout.js";

interface InviteEmail {
  brand: EmailBrand;
  to: string;
  invitedBy: string;
  url: string;
}

export function inviteEmail({ brand, to, invitedBy, url }: InviteEmail): Email {
  const subject = `${invitedBy} invited you to ${brand.name}`;
  const intro = `${invitedBy} invited you to join ${brand.name}.`;
  const expiry = `This invite expires in ${String(INVITE_TTL_DAYS)} days and works once.`;
  const body = [
    heading("You're invited"),
    paragraph(escapeHtml(intro)),
    button("Accept invite", url),
    paragraph(expiry),
    subcopy(
      `If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(url)}" style="color:${DEFAULT_ACCENT};">${escapeHtml(url)}</a>`,
    ),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: `${intro}\n\nAccept the invite with this link:\n${url}\n\n${expiry}\n`,
  };
}
