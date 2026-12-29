import type { Database } from "@devidian/db";
import type { ChatRooms } from "../chat/chat-rooms.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { NotificationPeople } from "../notifications/notification-people.js";
import type { DecisionAccess } from "../polls/decision-access.js";
import type { MeetingNoticesRepository } from "../meetings/meeting-notices.repository.js";
import type { SprintEndsRepository } from "../sprints/sprint-ends.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TaskSocialRepository } from "../tasks/task-social.repository.js";
import type { VaultAccess } from "../vault/vault-access.js";
import { createDailyTasksRepository } from "./daily-tasks.repository.js";
import { createDailyTasksService } from "./daily-tasks.service.js";
import { createInboxRepository } from "./inbox.repository.js";
import { createInboxService } from "./inbox.service.js";
import { createNoteNotices } from "./note-notices.js";
import { createNotifier } from "./notifier.js";
import { createRecipientsRepository } from "./recipients.repository.js";
import { createTaskNotices } from "./task-notices.js";

interface InboxParts {
  access: TaskAccessRepository;
  members: MembersRepository;
  people: NotificationPeople;
  collaborators: TaskSocialRepository["collaborators"];
  vaultAccess: VaultAccess;
  sprints: SprintEndsRepository;
  meetingNotices: MeetingNoticesRepository;
  chats: ChatRooms;
  decisions: DecisionAccess;
  onAdded: (userIds: string[]) => void;
}

export function createInbox(db: Database, parts: InboxParts) {
  const { access, members, people, collaborators, vaultAccess, sprints, meetingNotices } = parts;
  const { chats, decisions, onAdded } = parts;
  const repository = createInboxRepository(db);
  const recipients = createRecipientsRepository(db);
  const notify = createNotifier({
    inbox: repository,
    access,
    people,
    vaultAccess,
    chats,
    decisions,
    onAdded,
  });
  return {
    repository,
    notify,
    inbox: createInboxService({
      inbox: repository,
      access,
      vaultAccess,
      sprints,
      meetings: meetingNotices,
      chats,
      decisions,
    }),
    dailyTasks: createDailyTasksService(createDailyTasksRepository(db), access, people),
    notices: createTaskNotices({ notify, recipients, members, collaborators }),
    noteNotices: createNoteNotices({ notify, recipients, members, vaultAccess }),
  };
}

export type Inbox = ReturnType<typeof createInbox>;
