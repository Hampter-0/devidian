import type { Database } from "@devidian/db";
import type { MembersRepository } from "../members/members.repository.js";
import type { NotificationPeople } from "../notifications/notification-people.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TaskSocialRepository } from "../tasks/task-social.repository.js";
import { createDailyTasksRepository } from "./daily-tasks.repository.js";
import { createDailyTasksService } from "./daily-tasks.service.js";
import { createInboxRepository } from "./inbox.repository.js";
import { createInboxService } from "./inbox.service.js";
import { createNotifier } from "./notifier.js";
import { createRecipientsRepository } from "./recipients.repository.js";
import { createTaskNotices } from "./task-notices.js";

interface InboxParts {
  access: TaskAccessRepository;
  members: MembersRepository;
  people: NotificationPeople;
  collaborators: TaskSocialRepository["collaborators"];
}

export function createInbox(db: Database, { access, members, people, collaborators }: InboxParts) {
  const repository = createInboxRepository(db);
  return {
    inbox: createInboxService(repository, access),
    dailyTasks: createDailyTasksService(createDailyTasksRepository(db), access, people),
    notices: createTaskNotices({
      notify: createNotifier(repository, access, people),
      recipients: createRecipientsRepository(db),
      members,
      collaborators,
    }),
  };
}

export type Inbox = ReturnType<typeof createInbox>;
