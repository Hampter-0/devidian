import type { Database } from "@devidian/db";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import { emailBrand } from "../email/email-brand.js";
import type { Mailer } from "../email/mailer.js";
import { inboxTasks } from "../inbox/inbox-rows.js";
import type { MeetingNoticesRepository } from "../meetings/meeting-notices.repository.js";
import type { SendPush } from "../push/push-sender.js";
import { createPushRepository } from "../push/push.repository.js";
import { createPushService } from "../push/push.service.js";
import { createVapid } from "../push/vapid.js";
import type { SprintEndsRepository } from "../sprints/sprint-ends.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { ChatRooms } from "../chat/chat-rooms.js";
import type { DecisionAccess } from "../polls/decision-access.js";
import type { VaultAccess } from "../vault/vault-access.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import { createWriteNotifications } from "./notification-content.js";
import { createNotificationMailService } from "./notification-mail.service.js";
import { createOutbox } from "./outbox.repository.js";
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
  sendPush: SendPush;
  workspace: WorkspaceService;
  access: TaskAccessRepository;
  vaultAccess: VaultAccess;
  sprints: SprintEndsRepository;
  meetings: Pick<MeetingNoticesRepository, "visible">;
  chats: ChatRooms;
  decisions: DecisionAccess;
}

export function createNotifications(db: Database, parts: NotificationsParts) {
  const { env, logger, mailer, sendPush, workspace, access, sprints } = parts;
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
  const write = createWriteNotifications({
    ...parts,
    tasks: (ids) => inboxTasks(db, ids),
    appUrl: env.APP_URL,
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
        outbox: createOutbox(db, "email"),
        people,
        write,
        mailer,
        unsubscribe,
        brand: () => emailBrand(workspace, env),
        onError: (error) => {
          logger.error(error, "could not send a notification email");
        },
      }),
      push: createPushService({
        repository: createPushRepository(db),
        outbox: createOutbox(db, "push"),
        people,
        write,
        send: sendPush,
        publicKey: createVapid(env).publicKey,
        firebase: env.FIREBASE_ANDROID_CONFIG ?? null,
        appUrl: env.APP_URL,
        workspaceName: async () => (await workspace.get()).name,
        onError: (error) => {
          logger.error(error, "could not send a push message");
        },
      }),
    },
  };
}

export type NotificationServices = ReturnType<typeof createNotifications>["services"];
