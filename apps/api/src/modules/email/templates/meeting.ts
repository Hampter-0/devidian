import type { Email } from "../mailer.js";
import { escapeHtml } from "./escape.js";
import { button, renderLayout, subcopy, type EmailBrand } from "./layout.js";
import { occurrencesOf, type MeetingTimes } from "../../meetings/occurrences.js";
import { DEFAULT_ACCENT, describeRepeat } from "@devidian/shared";

interface MeetingEmail {
  brand: EmailBrand;
  to: string;
  meeting: MeetingTimes & {
    title: string;
    description: string;
    location: string;
    projectName: string;
  };
  cancelled: boolean;
  isUpdate: boolean;
  // Of who reads it.
  timezone: string;
  url: string;
}

function whenIs({ meeting, timezone }: MeetingEmail) {
  const [first] = occurrencesOf({ ...meeting, changes: [] }, meeting.startDate, meeting.startDate);
  if (!first) {
    return "";
  }
  const day = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone,
  });
  const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: timezone });
  const starts = day.format(new Date(first.startsAt));
  return `${starts} – ${time.format(new Date(first.endsAt))} (${timezone.replaceAll("_", " ")})`;
}

function headingOf({ cancelled, isUpdate, meeting }: MeetingEmail) {
  if (cancelled) {
    return `Cancelled: ${meeting.title}`;
  }
  if (isUpdate) {
    return `Updated: ${meeting.title}`;
  }
  return `Invitation: ${meeting.title}`;
}

// An invitation, or the news that it changed or is off; the calendar file does the rest.
export function meetingEmail(input: MeetingEmail): Email {
  const { brand, to, meeting, url } = input;
  const subject = headingOf(input);
  const lines = [
    ["When", whenIs(input)],
    ["Repeats", (meeting.repeat && describeRepeat(meeting.repeat)) ?? ""],
    ["Where", meeting.location],
    ["Project", meeting.projectName],
  ].filter(([, value]) => value !== "");
  const rows = lines.map(
    ([name = "", value = ""]) =>
      `<tr><td style="padding:4px 16px 4px 0;color:#718096;font-size:14px;vertical-align:top;">${name}</td><td style="padding:4px 0;color:#3d4852;font-size:14px;">${escapeHtml(value)}</td></tr>`,
  );
  const body = [
    `<h1 style="margin:0 0 12px;color:#3d4852;font-size:18px;">${escapeHtml(subject)}</h1>`,
    `<table role="presentation" cellpadding="0" cellspacing="0">${rows.join("\n")}</table>`,
  ];
  if (meeting.description) {
    body.push(
      `<p style="color:#3d4852;font-size:14px;line-height:1.5;white-space:pre-line;">${escapeHtml(meeting.description)}</p>`,
    );
  }
  const settings = `${brand.appUrl}/settings/notifications`;
  body.push(
    button("Open planning", url),
    subcopy(
      `Answers to this email don&#39;t reach anyone. <a href="${escapeHtml(settings)}" style="color:${DEFAULT_ACCENT};text-decoration:none;">Notification settings</a>`,
    ),
  );
  return {
    to,
    subject,
    html: renderLayout(brand, subject, body.join("\n")),
    text: [
      subject,
      lines.map(([name = "", value = ""]) => `${name}: ${value}`).join("\n"),
      meeting.description,
      url,
      `Notification settings: ${settings}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}
