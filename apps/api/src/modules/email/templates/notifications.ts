import { DEFAULT_ACCENT } from "@devidian/shared";
import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, renderLayout, subcopy, type EmailBrand } from "./layout.js";

export interface NotificationEntry {
  title: string;
  // Who did what, or when it is due.
  line: string;
  // The comment.
  excerpt?: string;
  // The tasks of the daily list.
  tasks?: { title: string; line: string; url: string }[];
  url: string;
}

interface NotificationsEmail {
  brand: EmailBrand;
  to: string;
  subject: string;
  entries: NotificationEntry[];
  // What the link that stops only this kind says, when there is just one kind.
  stop?: { label: string; url: string };
  stopAllUrl: string;
}

const LINK = `color:${DEFAULT_ACCENT};text-decoration:none;`;

function link(label: string, url: string, style = LINK) {
  return `<a href="${escapeHtml(url)}" style="${style}">${escapeHtml(label)}</a>`;
}

function entryHtml({ title, line, excerpt, tasks = [], url }: NotificationEntry) {
  const parts = [
    `<div style="font-size:16px;font-weight:600;line-height:1.4;">${link(title, url, "color:#3d4852;text-decoration:none;")}</div>`,
    `<div style="color:#718096;font-size:14px;line-height:1.5;">${escapeHtml(line)}</div>`,
  ];
  if (excerpt) {
    parts.push(
      `<div style="margin-top:8px;padding:8px 12px;border-left:3px solid ${DEFAULT_ACCENT};background-color:#f7f7fa;color:#3d4852;font-size:14px;line-height:1.5;white-space:pre-line;">${escapeHtml(excerpt)}</div>`,
    );
  }
  for (const task of tasks) {
    parts.push(
      `<div style="margin-top:6px;color:#718096;font-size:14px;line-height:1.5;">${link(task.title, task.url)} &middot; ${escapeHtml(task.line)}</div>`,
    );
  }
  return `<tr><td style="padding:14px 0;border-bottom:1px solid #e8e5ef;">${parts.join("\n")}</td></tr>`;
}

function entryText({ title, line, excerpt, tasks = [], url }: NotificationEntry) {
  const lines = [title, line];
  if (excerpt) {
    lines.push(excerpt.replace(/^/gm, "> "));
  }
  lines.push(...tasks.map((task) => `- ${task.title} (${task.line}): ${task.url}`));
  return [...lines, url].filter(Boolean).join("\n");
}

function buttonFor({ appUrl }: EmailBrand, entries: NotificationEntry[]) {
  const [first] = entries;
  if (first && entries.length === 1 && !first.tasks) {
    return { label: "Open task", url: first.url };
  }
  return { label: "Open inbox", url: `${appUrl}/inbox` };
}

export function notificationsEmail(input: NotificationsEmail): Email {
  const { brand, to, subject, entries, stop, stopAllUrl } = input;
  const open = buttonFor(brand, entries);
  const manage = { label: "Notification settings", url: `${brand.appUrl}/settings/notifications` };
  const links = [manage, stop ?? [], { label: "Stop all notification emails", url: stopAllUrl }];
  const footer = links.flat();
  const body = [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${entries.map(entryHtml).join("\n")}</table>`,
    button(open.label, open.url),
    subcopy(footer.map(({ label, url }) => link(label, url)).join(" &middot; ")),
  ].join("\n");

  return {
    to,
    subject,
    html: renderLayout(brand, subject, body),
    text: [
      ...entries.map(entryText),
      footer.map(({ label, url }) => `${label}: ${url}`).join("\n"),
    ].join("\n\n"),
  };
}
