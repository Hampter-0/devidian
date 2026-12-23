import { createHmac, timingSafeEqual } from "node:crypto";
import type { NotificationKind, NotificationSettings } from "@devidian/shared";
import type { NotificationPeople } from "./notification-people.js";
import type { NotificationSettingsRepository } from "./notification-settings.repository.js";
import type { RemindersRepository } from "./reminders.repository.js";

export interface Unsubscribe {
  // Proves an email was sent to this person, so its link works without signing in.
  token: (userId: string) => string;
  // Stops all email, or only that of one kind. False for a token that isn't ours.
  stop: (token: string, kind?: NotificationKind) => Promise<boolean>;
}

interface UnsubscribeParts {
  settings: Pick<NotificationSettingsRepository, "change">;
  people: Pick<NotificationPeople, "of">;
  reminders: Pick<RemindersRepository, "stopEmail">;
  secret: string;
}

function changesFor(kind: NotificationKind | undefined, settings: NotificationSettings) {
  if (!kind) {
    return { email: false };
  }
  if (kind === "reminder") {
    return { reminders: settings.reminders.map((moment) => ({ ...moment, email: false })) };
  }
  return { channels: { [kind]: { ...settings.channels[kind], email: false } } };
}

export function createUnsubscribe(parts: UnsubscribeParts): Unsubscribe {
  const { settings, people, reminders, secret } = parts;

  function signature(userId: string) {
    return createHmac("sha256", secret).update(`unsubscribe:${userId}`).digest("base64url");
  }

  function userOf(token: string) {
    const [userId = "", given = ""] = token.split(".");
    const [expected, received] = [Buffer.from(signature(userId)), Buffer.from(given)];
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      return undefined;
    }
    return userId;
  }

  return {
    token: (userId) => `${userId}.${signature(userId)}`,
    stop: async (token, kind) => {
      const userId = userOf(token);
      if (!userId) {
        return false;
      }
      const [person] = await people.of([userId]);
      if (!person) {
        return false;
      }
      await settings.change(userId, changesFor(kind, person.settings));
      if (kind === "reminder") {
        await reminders.stopEmail(userId);
      }
      return true;
    },
  };
}
