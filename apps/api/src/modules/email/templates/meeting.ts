import type { Email } from "../mailer.js";
import {
  button,
  createEmail,
  fields,
  lead,
  link,
  note,
  QUIET_LINK,
  title,
  type EmailBrand,
} from "./layout.js";
import { occurrencesOf, type MeetingTimes } from "../../meetings/occurrences.js";
import { describeRepeat } from "@devidian/shared";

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
  const all: [string, string][] = [
    ["When", whenIs(input)],
    ["Repeats", (meeting.repeat && describeRepeat(meeting.repeat)) ?? ""],
    ["Where", meeting.location],
    ["Project", meeting.projectName],
  ];
  const lines = all.filter(([, value]) => value !== "");
  const body = [title(subject)];
  if (meeting.description) {
    body.push(lead(meeting.description));
  }
  const settings = `${brand.appUrl}/settings/notifications`;
  body.push(
    fields(lines),
    button("Open planning", url),
    note(
      `Answers to this email don&#39;t reach anyone. ${link("Notification settings", settings, QUIET_LINK)}`,
    ),
  );
  return createEmail({
    brand,
    to,
    subject,
    body: body.join("\n"),
    text: [
      subject,
      lines.map(([name, value]) => `${name}: ${value}`).join("\n"),
      meeting.description,
      url,
      `Notification settings: ${settings}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
  });
}
