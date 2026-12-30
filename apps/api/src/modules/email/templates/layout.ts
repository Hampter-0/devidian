import { accentOnWhite, accentTones, DEFAULT_ACCENT } from "@devidian/shared";
import type { Email } from "../mailer.js";
import { EMAIL_CSS, LIGHT_ACCENT } from "./email-css.js";
import { escapeHtml } from "./escape.js";

export interface EmailBrand {
  name: string;
  appUrl: string;
  accent: string | null;
  // Goes along inside the email, so it also shows where images from the web are blocked.
  logo?: { content: Buffer; contentType: string };
}

interface EmailParts {
  brand: EmailBrand;
  to: string;
  subject: string;
  // What is inside the white card.
  body: string;
  text: string;
}

const LOGO_ID = "logo";

export const heading = (text: string) => `<h1>${escapeHtml(text)}</h1>`;

export const paragraph = (html: string) => `<p>${html}</p>`;

export const link = (label: string, url: string, style = `color:${DEFAULT_ACCENT}`) =>
  `<a href="${escapeHtml(url)}" style="${style}">${escapeHtml(label)}</a>`;

export const QUIET_LINK = "color:#64748b";

// Of an email about something in the app.
export const title = (text: string) =>
  `<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a">${escapeHtml(text)}</h1>`;

export const lead = (text: string) =>
  `<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;white-space:pre-line">${escapeHtml(text)}</p>`;

export const subcopy = (html: string) =>
  `<div style="margin-top:25px;padding-top:25px;border-top:1px solid #e8e5ef"><p style="margin:0;font-size:14px;overflow-wrap:anywhere">${html}</p></div>`;

// Small and quiet, below the button.
export const note = (html: string) =>
  `<p class="sub" style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#64748b">${html}</p>`;

export const facts = (lines: string[]) =>
  `<ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`;

const CELL = "border-top:1px solid #e2e8f0;vertical-align:top";

export function fields(rows: [string, string][]) {
  const html = rows.map(
    ([name, value]) =>
      `<tr><td style="padding:8px 16px 8px 0;${CELL};font-size:13px;color:#64748b;width:1%;white-space:nowrap">${escapeHtml(name)}</td><td style="padding:8px 0;${CELL};font-size:14px;color:#0f172a;word-break:break-word;overflow-wrap:anywhere">${escapeHtml(value)}</td></tr>`,
  );
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-bottom:1px solid #e2e8f0">${html.join("")}</table>`;
}

export function button(label: string, url: string) {
  return `<table class="action" align="center" width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr><td align="center"><table cellpadding="0" cellspacing="0" role="presentation"><tr><td class="button-cell" align="center" bgcolor="#2d3748" style="background-color: #2d3748; border-radius: 4px;"><a href="${escapeHtml(url)}" class="button-link" target="_blank" rel="noopener" style="display: block; border-radius: 4px; padding: 10px 22px; color: #ffffff; font-size: 15px; line-height: 20px; text-decoration: none; text-align: center;">${escapeHtml(label)}</a></td></tr></table></td></tr></table>`;
}

function headerOf({ name, logo }: EmailBrand) {
  if (logo) {
    return `<img src="cid:${LOGO_ID}" class="logo" height="75" alt="${escapeHtml(name)}">`;
  }
  return escapeHtml(name);
}

function attachmentsOf({ logo }: EmailBrand): Email["attachments"] {
  if (!logo) {
    return undefined;
  }
  return [{ cid: LOGO_ID, filename: "logo", contentDisposition: "inline", ...logo }];
}

function page(brand: EmailBrand, title: string, content: string) {
  const year = String(new Date().getFullYear());
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
<title>${escapeHtml(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<style>
@media only screen and (max-width: 600px) {
  .inner-body,
  .footer {
    width: 100% !important;
  }
}
${EMAIL_CSS}
</style>
</head>
<body>
<table class="wrapper" width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr><td align="center">
<table class="content" width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr><td class="header"><a href="${escapeHtml(brand.appUrl)}" style="display: inline-block;">${headerOf(brand)}</a></td></tr>
<tr><td class="body" width="100%" style="border: hidden !important;">
<table class="inner-body" align="center" width="570" cellpadding="0" cellspacing="0" role="presentation">
<tr><td class="content-cell">
${content}
</td></tr>
</table>
</td></tr>
<tr><td>
<table class="footer" align="center" width="570" cellpadding="0" cellspacing="0" role="presentation">
<tr><td class="content-cell" align="center">
&copy; ${year} ${escapeHtml(brand.name)}. All rights reserved.
</td></tr>
</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

// Links are written in the colour of the app; here they get the one of the workspace.
function inAccent(html: string, accent: string | null) {
  return html
    .replaceAll(DEFAULT_ACCENT, accentOnWhite(accent))
    .replaceAll(LIGHT_ACCENT, accentTones(accent)["--color-obsidian-300"]);
}

export function createEmail({ brand, to, subject, body, text }: EmailParts): Email {
  const html = inAccent(page(brand, subject, body), brand.accent);
  return { to, subject, html, text, attachments: attachmentsOf(brand) };
}
