import { accentOnWhite, DEFAULT_ACCENT } from "@devidian/shared";
import { escapeHtml } from "./escape.js";

export interface EmailBrand {
  name: string;
  appUrl: string;
  accent: string | null;
  // Absolute URL of a PNG/JPG logo; mail clients don't render SVG, so it can be absent.
  logoUrl?: string;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function header(brand: EmailBrand) {
  const name = escapeHtml(brand.name);
  if (brand.logoUrl) {
    return `<img src="${escapeHtml(brand.logoUrl)}" width="48" height="48" alt="${name}" style="display:block;margin:0 auto;border:0;border-radius:10px;">`;
  }
  return `<span style="color:#3d4852;font-size:19px;font-weight:bold;">${name}</span>`;
}

export function paragraph(html: string) {
  return `<p style="margin:0 0 16px;color:#718096;font-size:16px;line-height:1.5;">${html}</p>`;
}

export function heading(text: string) {
  return `<h1 style="margin:0 0 16px;color:#3d4852;font-size:18px;font-weight:bold;">${escapeHtml(text)}</h1>`;
}

export function button(label: string, url: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0;"><tr><td align="center">
<a href="${escapeHtml(url)}" style="display:inline-block;background-color:${DEFAULT_ACCENT};border:solid ${DEFAULT_ACCENT};border-width:10px 20px;border-radius:6px;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

export function subcopy(html: string) {
  return `<p style="margin:25px 0 0;padding-top:25px;border-top:1px solid #e8e5ef;color:#718096;font-size:13px;line-height:1.5;word-break:break-all;">${html}</p>`;
}

// The parts of an email are written in the default accent; here they get the one of the workspace.
export function renderLayout(brand: EmailBrand, title: string, content: string) {
  const body = content.replaceAll(DEFAULT_ACCENT, accentOnWhite(brand.accent));
  const year = String(new Date().getFullYear());
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#edf2f7;font-family:${FONT};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#edf2f7;">
<tr><td align="center" style="padding:25px 0;">
<a href="${escapeHtml(brand.appUrl)}" style="text-decoration:none;">${header(brand)}</a>
</td></tr>
<tr><td align="center" style="padding:0 12px;">
<table role="presentation" width="570" cellpadding="0" cellspacing="0" style="width:100%;max-width:570px;background-color:#ffffff;border:1px solid #e8e5ef;border-radius:4px;">
<tr><td style="padding:32px;font-family:${FONT};">
${body}
</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:32px 12px;color:#b0adc5;font-size:12px;font-family:${FONT};">
&copy; ${year} ${escapeHtml(brand.name)}. All rights reserved.
</td></tr>
</table>
</body>
</html>`;
}
