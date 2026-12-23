import {
  DEFAULT_NOTIFICATION_SETTINGS,
  withChanges,
  type NotificationChangesInput,
  type NotificationSettingsPage,
  type SessionUser,
} from "@devidian/shared";
import type { NotificationSettingsRepository } from "./notification-settings.repository.js";

export interface NotificationSettingsService {
  get: (actor: SessionUser) => Promise<NotificationSettingsPage>;
  change: (
    actor: SessionUser,
    changes: NotificationChangesInput,
  ) => Promise<NotificationSettingsPage>;
  // Follows the workspace again in everything.
  reset: (actor: SessionUser) => Promise<NotificationSettingsPage>;
  setBrowserTimezone: (actor: SessionUser, timezone: string) => Promise<void>;
  // What everyone has who didn't choose something else.
  defaults: {
    get: () => Promise<NotificationSettingsPage>;
    change: (changes: NotificationChangesInput) => Promise<NotificationSettingsPage>;
    reset: () => Promise<NotificationSettingsPage>;
  };
}

export function createNotificationSettingsService(
  repository: NotificationSettingsRepository,
  mail: boolean,
): NotificationSettingsService {
  async function getDefaults() {
    const changes = await repository.defaults();
    return {
      settings: withChanges(DEFAULT_NOTIFICATION_SETTINGS, changes),
      changed: Object.keys(changes).length > 0,
      mail,
    };
  }

  async function get({ id }: SessionUser) {
    const { settings } = await getDefaults();
    const [row] = await repository.people([id]);
    const changes = row?.changes ?? {};
    return {
      settings: withChanges(settings, changes),
      changed: Object.keys(changes).length > 0,
      mail,
    };
  }

  return {
    get,
    change: async (actor, changes) => {
      await repository.change(actor.id, changes);
      return get(actor);
    },
    reset: async (actor) => {
      await repository.reset(actor.id);
      return get(actor);
    },
    setBrowserTimezone: (actor, timezone) => repository.setBrowserTimezone(actor.id, timezone),
    defaults: {
      get: getDefaults,
      change: async (changes) => {
        await repository.changeDefaults(changes);
        return getDefaults();
      },
      reset: async () => {
        await repository.resetDefaults();
        return getDefaults();
      },
    },
  };
}
