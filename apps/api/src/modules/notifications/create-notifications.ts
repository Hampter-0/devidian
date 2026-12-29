import type { Database } from "@devidian/db";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import { emailBrand } from "../email/email-brand.js";
import type { Mailer } from "../email/mailer.js";
import type { SprintEndsRepository } from "../sprints/sprint-ends.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { ChatRooms } from "../chat/chat-rooms.js";
import type { DecisionAccess } from "../polls/decision-access.js";
import type { VaultAccess } from "../vault/vault-access.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import { createNotificationMailRepository } from "./notification-mail.repository.js";
import { createNotificationMailService } from "./notification-mail.service.js";
import { createNotificationPeople } from "./notification-people.js";
import { createNotificationSettingsRepository } from "./notification-settings.repository.js";
import { createNotificationSettingsService } from "./notification-settings.service.js";
import { createRemindersRepository } from "./reminders.repository.js";
import { createRemindersService } from "./reminders.service.js";
import { createSprintReminders } from "./sprint-reminders.js";
import { createTaskRemindersService } from "./task-reminders.service.js";
import { createUnsubscribe } from "./unsubscribe.service.js";

interface NotificationsParts {
  env: Env;
  logger: Logger;
  mailer: Mailer;
  workspace: WorkspaceService;
  access: TaskAccessRepository;
  vaultAccess: VaultAccess;
  sprints: SprintEndsRepository;
  chats: ChatRooms;
  decisions: DecisionAccess;
}

export function createNotifications(db: Database, parts: NotificationsParts) {
  const { env, logger, mailer, workspace, access, vaultAccess, sprints, chats, decisions } = parts;
  // In development emails without a server end up in the log.
  const mail = env.SMTP_HOST !== undefined || env.NODE_ENV !== "production";
  const settingsRepository = createNotificationSettingsRepository(db);
  const remindersRepository = createRemindersRepository(db);
  const people = createNotificationPeople(settingsRepository, mail);
  const notificationSettings = createNotificationSettingsService(settingsRepository, mail);
  const unsubscribe = createUnsubscribe({
    settings: settingsRepository,
    people,
    reminders: remindersRepository,
    secret: env.AUTH_SECRET,
  });
  return {
    people,
    services: {
      notificationSettings,
      unsubscribe,
      reminders: createRemindersService(
        remindersRepository,
        people,
        access,
        createSprintReminders(sprints),
      ),
      taskReminders: createTaskRemindersService(remindersRepository, notificationSettings, access),
      notificationMail: createNotificationMailService({
        repository: createNotificationMailRepository(db),
        people,
        access,
        vaultAccess,
        sprints,
        chats,
        decisions,
        mailer,
        unsubscribe,
        brand: () => emailBrand(workspace, env),
        onError: (error) => {
          logger.error(error, "could not send a notification email");
        },
      }),
    },
  };
}

export type NotificationServices = ReturnType<typeof createNotifications>["services"];
