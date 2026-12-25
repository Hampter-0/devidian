import type { CalendarFeed, SessionUser } from "@devidian/shared";
import { randomBytes } from "node:crypto";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import type { CalendarFeedRepository } from "./calendar-feed.repository.js";
import { feedIcs } from "./ics.js";
import { toIcsMeeting } from "./meeting-rows.js";
import { invited } from "./invited.js";
import type { MeetingsRepository } from "./meetings.repository.js";

export interface CalendarFeedService {
  get: (actor: SessionUser) => Promise<CalendarFeed>;
  // Makes the link, or another one in its place.
  renew: (actor: SessionUser) => Promise<CalendarFeed>;
  setTasks: (actor: SessionUser, tasks: boolean) => Promise<CalendarFeed>;
  remove: (actor: SessionUser) => Promise<void>;
  // What the link gives; undefined for one that doesn't work anymore.
  read: (token: string, now?: Date) => Promise<string | undefined>;
}

interface FeedParts {
  feeds: CalendarFeedRepository;
  meetings: Pick<MeetingsRepository, "everywhere" | "people">;
  access: Pick<TaskAccessRepository, "visible">;
  workspace: Pick<WorkspaceService, "get">;
  appUrl: string;
}

export function createCalendarFeedService(parts: FeedParts): CalendarFeedService {
  const { feeds, meetings, access, workspace, appUrl } = parts;

  async function get({ id }: Pick<SessionUser, "id">): Promise<CalendarFeed> {
    const feed = await feeds.ofUser(id);
    if (!feed) {
      return { url: null, tasks: false };
    }
    return { url: `${appUrl}/api/calendar/${feed.token}.ics`, tasks: feed.tasks };
  }

  async function tasksOf(userId: string) {
    const tasks = await feeds.tasks(userId);
    const visible = await access.visible(
      userId,
      tasks.map(({ id }) => id),
    );
    return tasks
      .filter(({ id }) => visible.has(id))
      .map(({ ref, ...task }) => ({ ...task, url: `${appUrl}/tasks/${ref}` }));
  }

  return {
    get,
    renew: async (actor) => {
      await feeds.setToken(actor.id, randomBytes(32).toString("base64url"));
      return get(actor);
    },
    setTasks: async (actor, tasks) => {
      await feeds.setTasks(actor.id, tasks);
      return get(actor);
    },
    remove: (actor) => feeds.remove(actor.id),
    read: async (token, now = new Date()) => {
      const feed = await feeds.byToken(token);
      if (!feed) {
        return undefined;
      }
      const all = await meetings.everywhere(false);
      const people = await meetings.people([...new Set(all.map(({ projectId }) => projectId))]);
      const own = all.filter((meeting) =>
        invited(meeting, people.get(meeting.projectId) ?? []).some(({ id }) => id === feed.userId),
      );
      let tasks: Awaited<ReturnType<typeof tasksOf>> = [];
      if (feed.tasks) {
        tasks = await tasksOf(feed.userId);
      }
      const { name } = await workspace.get();
      return feedIcs(
        name,
        own.map((one) => toIcsMeeting(one, `${appUrl}/projects/${one.projectKey}/planning`)),
        tasks,
        now,
      );
    },
  };
}
