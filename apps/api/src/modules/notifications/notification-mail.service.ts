import type { NotificationKind } from "@devidian/shared";
import type { Mailer } from "../email/mailer.js";
import type { EmailBrand } from "../email/templates/layout.js";
import { notificationsEmail, type NotificationEntry } from "../email/templates/notifications.js";
import type { NotificationRow } from "../inbox/inbox-rows.js";
import { clockIn } from "./clock.js";
import type { WriteNotifications } from "./notification-content.js";
import { stopLabel } from "./notification-entries.js";
import type { Outbox } from "./outbox.repository.js";
import type { NotificationPeople, NotifiedPerson } from "./notification-people.js";
import { isQuiet } from "./quiet.js";
import type { Unsubscribe } from "./unsubscribe.service.js";

export interface NotificationMailService {
  // Sends everyone what is waiting for them, in one email a person.
  run: (now?: Date) => Promise<void>;
}

interface NotificationMailParts {
  outbox: Outbox;
  people: NotificationPeople;
  write: WriteNotifications;
  mailer: Mailer;
  brand: () => Promise<EmailBrand>;
  unsubscribe: Pick<Unsubscribe, "token">;
  onError: (error: unknown) => void;
}

function subjectOf(entries: NotificationEntry[], kinds: NotificationKind[], workspace: string) {
  const [first] = entries;
  if (first && entries.length === 1) {
    return [first.title, first.line].filter(Boolean).join(" - ");
  }
  if (kinds.length === 1 && kinds[0] === "reminder") {
    return `${String(entries.length)} reminders from ${workspace}`;
  }
  return `${String(entries.length)} updates from ${workspace}`;
}

// They saw it in the app before the email went out, or turned it off by then.
function isStillWanted({ item }: NotificationRow, { settings }: NotifiedPerson) {
  if (!settings.email || item.readAt !== null || item.archivedAt !== null) {
    return false;
  }
  return item.kind === "reminder" || settings.channels[item.kind].email;
}

export function createNotificationMailService(
  parts: NotificationMailParts,
): NotificationMailService {
  const { outbox, people, write, mailer, unsubscribe } = parts;

  async function send(person: NotifiedPerson, rows: NotificationRow[], today: string) {
    const shown = await write(person.id, rows, today);
    if (shown.length === 0) {
      return;
    }
    const brand = await parts.brand();
    const entries = shown.flatMap((one) => one.entries);
    const kinds = [...new Set(shown.map(({ item }) => item.kind))];
    const token = encodeURIComponent(unsubscribe.token(person.id));
    const stopAllUrl = `${brand.appUrl}/unsubscribe?token=${token}`;
    const [kind] = kinds;
    let stop: { label: string; url: string } | undefined;
    if (kind && kinds.length === 1) {
      stop = { label: stopLabel(kind), url: `${stopAllUrl}&kind=${kind}` };
    }
    const subject = subjectOf(entries, kinds, brand.name);
    const email = notificationsEmail({
      brand,
      to: person.email,
      subject,
      entries,
      stop,
      stopAllUrl,
    });
    await mailer.send({
      ...email,
      headers: {
        "List-Unsubscribe": `<${brand.appUrl}/api/unsubscribe?token=${token}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
  }

  async function handle(person: NotifiedPerson, now: Date) {
    const clock = clockIn(person.timezone, now);
    if (isQuiet(person.settings.quiet, clock)) {
      return;
    }
    const rows = await outbox.claim(person.id, now);
    await send(
      person,
      rows.filter((row) => isStillWanted(row, person)),
      clock.day,
    );
    await outbox.sent(rows.map(({ item }) => item.id));
  }

  return {
    run: async (now = new Date()) => {
      for (const person of await people.of(await outbox.waiting(now))) {
        try {
          await handle(person, now);
        } catch (error) {
          parts.onError(error);
        }
      }
      await outbox.cleanUp(now);
    },
  };
}
