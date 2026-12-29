import {
  channelsFor,
  DEFAULT_NOTIFICATION_SETTINGS,
  withChanges,
  type Channels,
  type NotificationSettings,
} from "@devidian/shared";
import type {
  NotificationSettingsRepository,
  PersonRow,
} from "./notification-settings.repository.js";

export interface NotifiedPerson extends Omit<PersonRow, "changes" | "canPush"> {
  settings: NotificationSettings;
  // Where something they want in these places ends up.
  channels: (wanted: Channels) => Channels;
}

export interface NotificationPeople {
  of: (ids: string[]) => Promise<NotifiedPerson[]>;
  all: () => Promise<NotifiedPerson[]>;
}

export function createNotificationPeople(
  repository: Pick<NotificationSettingsRepository, "people" | "defaults">,
  mail: boolean,
): NotificationPeople {
  async function read(ids?: string[]) {
    const [rows, defaults] = await Promise.all([repository.people(ids), repository.defaults()]);
    const base = withChanges(DEFAULT_NOTIFICATION_SETTINGS, defaults);
    return rows.map(({ changes, canPush, ...row }) => {
      const settings = withChanges(base, changes);
      const channels = (wanted: Channels) => {
        const { push, ...rest } = channelsFor(wanted, settings.email, mail);
        return { ...rest, push: push && canPush };
      };
      return { ...row, settings, channels };
    });
  }
  return { of: (ids) => read(ids), all: () => read() };
}
