import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import {
  button,
  createEmail,
  lead,
  link,
  note,
  QUIET_LINK,
  title,
  type EmailBrand,
} from "./layout.js";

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

const ROW = "padding:16px 0;border-bottom:1px solid #e2e8f0";
const NAME = "color:#0f172a;text-decoration:none";
const QUIET = "font-size:14px;line-height:1.5;color:#64748b";

function detailsHtml({ excerpt, tasks = [] }: NotificationEntry) {
  const parts = tasks.map(
    (task) =>
      `<p style="margin:6px 0 0;${QUIET}">${link(task.title, task.url)} - ${escapeHtml(task.line)}</p>`,
  );
  if (excerpt) {
    const text = `<p style="margin:0;font-size:15px;white-space:pre-line">${escapeHtml(excerpt)}</p>`;
    parts.unshift(`<div class="panel"><div class="panel-content">${text}</div></div>`);
  }
  return parts.join("\n");
}

function entryHtml(entry: NotificationEntry) {
  const name = `<h2 style="margin:0 0 4px;font-size:16px;line-height:1.4;color:#0f172a">${link(entry.title, entry.url, NAME)}</h2>`;
  const line = `<p style="margin:0;${QUIET}">${escapeHtml(entry.line)}</p>`;
  return `<tr><td style="${ROW}">${name}${line}${detailsHtml(entry)}</td></tr>`;
}

function entriesHtml(entries: NotificationEntry[]) {
  const [first] = entries;
  if (first && entries.length === 1) {
    return [title(first.title), lead(first.line), detailsHtml(first)].join("\n");
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">${entries.map(entryHtml).join("\n")}</table>`;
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
    entriesHtml(entries),
    button(open.label, open.url),
    note(footer.map(({ label, url }) => link(label, url, QUIET_LINK)).join(" - ")),
  ].join("\n");

  return createEmail({
    brand,
    to,
    subject,
    body,
    text: [
      ...entries.map(entryText),
      footer.map(({ label, url }) => `${label}: ${url}`).join("\n"),
    ].join("\n\n"),
  });
}
