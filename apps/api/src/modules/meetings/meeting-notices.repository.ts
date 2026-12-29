import {
  and,
  eq,
  inArray,
  isNull,
  meeting,
  notification,
  project,
  type Database,
} from "@devidian/db";
import type { InboxMeeting } from "@devidian/shared";
import type { Recipient } from "../inbox/inbox.repository.js";
import { invited } from "./invited.js";
import type { MeetingsRepository } from "./meetings.repository.js";

export type MeetingNews = "invited" | "changed" | "cancelled";

export interface MeetingNoticesRepository {
  add: (
    recipients: Recipient[],
    meetingId: string,
    actorId: string,
    news: MeetingNews,
  ) => Promise<void>;
  // Which of these the user is invited to, or was until it was called off.
  visible: (userId: string, ids: string[]) => Promise<Map<string, InboxMeeting>>;
}

export function createMeetingNoticesRepository(
  db: Database,
  meetings: Pick<MeetingsRepository, "people" | "everywhere">,
): MeetingNoticesRepository {
  return {
    add: async (recipients, meetingId, actorId, news) => {
      if (recipients.length === 0) {
        return;
      }
      const userIds = recipients.map(({ userId }) => userId);
      await db.transaction(async (tx) => {
        // Only the last thing that happened to it matters.
        await tx
          .delete(notification)
          .where(
            and(
              eq(notification.meetingId, meetingId),
              inArray(notification.userId, userIds),
              isNull(notification.readAt),
              isNull(notification.archivedAt),
              eq(notification.bookmarked, false),
            ),
          );
        await tx.insert(notification).values(
          recipients.map((recipient) => ({
            ...recipient,
            meetingId,
            actorId,
            kind: "meeting" as const,
            text: news,
          })),
        );
      });
    },
    visible: async (userId, ids) => {
      if (ids.length === 0) {
        return new Map();
      }
      const rows = await db
        .select({
          id: meeting.id,
          title: meeting.title,
          cancelledAt: meeting.cancelledAt,
          projectKey: project.key,
          projectName: project.name,
        })
        .from(meeting)
        .innerJoin(project, eq(project.id, meeting.projectId))
        .where(inArray(meeting.id, ids));
      const all = (await meetings.everywhere(true)).filter(({ id }) => ids.includes(id));
      const people = await meetings.people([...new Set(all.map(({ projectId }) => projectId))]);
      const seen = new Set(
        all
          .filter((one) =>
            invited(one, people.get(one.projectId) ?? []).some(({ id }) => id === userId),
          )
          .map(({ id }) => id),
      );
      return new Map(
        rows
          .filter(({ id }) => seen.has(id))
          .map(({ cancelledAt, ...row }) => [row.id, { ...row, cancelled: cancelledAt !== null }]),
      );
    },
  };
}
