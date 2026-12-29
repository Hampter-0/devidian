import {
  firstRepeat,
  meetingDays,
  type ChangeOccurrenceInput,
  type Meeting,
  type Planning,
  type SaveMeetingInput,
  type SessionUser,
} from "@devidian/shared";
import { deliveryOf, goesSomewhere } from "../notifications/delivery.js";
import type { NotificationPeople } from "../notifications/notification-people.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { MeetingNews, MeetingNoticesRepository } from "./meeting-notices.repository.js";
import type { StoredMeeting } from "./meeting-rows.js";
import { invited, type ProjectPerson } from "./invited.js";
import type { MeetingsRepository } from "./meetings.repository.js";
import { occurrencesOf } from "./occurrences.js";

export interface MeetingsService {
  // Undefined, as with the others, for what this person can't see.
  list: (
    actor: SessionUser,
    key: string,
    range: { from: string; to: string },
  ) => Promise<Planning | undefined>;
  create: (
    actor: SessionUser,
    key: string,
    input: SaveMeetingInput,
  ) => Promise<Meeting | undefined>;
  update: (
    actor: SessionUser,
    key: string,
    id: string,
    input: SaveMeetingInput,
  ) => Promise<Meeting | undefined>;
  cancel: (actor: SessionUser, key: string, id: string) => Promise<boolean>;
  change: (
    actor: SessionUser,
    key: string,
    id: string,
    day: string,
    change: ChangeOccurrenceInput | null,
  ) => Promise<boolean>;
}

interface MeetingsParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  meetings: MeetingsRepository;
  notices: Pick<MeetingNoticesRepository, "add">;
  people: Pick<NotificationPeople, "of">;
}

function toMeeting(stored: StoredMeeting, people: ProjectPerson[]): Meeting {
  const known = new Set(people.map(({ id }) => id));
  return {
    id: stored.id,
    title: stored.title,
    description: stored.description,
    location: stored.location,
    startDate: stored.startDate,
    startTime: stored.startTime,
    minutes: stored.minutes,
    timezone: stored.timezone,
    repeat: stored.repeat,
    untilDate: stored.untilDate,
    everyone: stored.everyone,
    personIds: stored.personIds.filter((id) => known.has(id)),
    teamIds: stored.teamIds,
    people: invited(stored, people).map(({ id, name, image }) => ({ id, name, image })),
  };
}

// Its first day fits the rule, as calendars expect.
function fitted(input: SaveMeetingInput): SaveMeetingInput {
  if (!input.repeat) {
    return { ...input, untilDate: null };
  }
  return { ...input, startDate: firstRepeat(input.repeat, input.startDate) };
}

const daysOf = (one: Pick<SaveMeetingInput, "startDate" | "startTime" | "timezone" | "repeat">) =>
  JSON.stringify([one.startDate, one.startTime, one.timezone, one.repeat]);

// Meetings belong to everyone who can see the project, like its sprints.
export function createMeetingsService(parts: MeetingsParts): MeetingsService {
  const { projects, meetings, notices, people } = parts;

  async function enter(actor: SessionUser, key: string) {
    const project = await projects.findVisible(actor.id, key.toUpperCase());
    if (!project) {
      return undefined;
    }
    const all = (await meetings.people([project.id])).get(project.id) ?? [];
    return { projectId: project.id, all };
  }

  async function locate(actor: SessionUser, key: string, id: string) {
    const room = await enter(actor, key);
    const found = room && (await meetings.find(room.projectId, id));
    if (!found) {
      return undefined;
    }
    return { ...room, found };
  }

  async function tell(ids: string[], meetingId: string, actorId: string, news: MeetingNews) {
    const others = await people.of(ids.filter((id) => id !== actorId));
    const now = new Date();
    const recipients = others
      .map(({ id, settings, channels }) => {
        // The invitation has an email of its own.
        const wanted = { ...channels(settings.channels.meeting), email: false };
        return { userId: id, ...deliveryOf(wanted, now) };
      })
      .filter(goesSomewhere);
    await notices.add(recipients, meetingId, actorId, news);
  }

  const idsOf = (stored: StoredMeeting, all: ProjectPerson[]) =>
    invited(stored, all).map(({ id }) => id);

  // Only people and teams of the project.
  function checked(input: SaveMeetingInput, all: ProjectPerson[]): SaveMeetingInput {
    const known = new Set(all.map(({ id }) => id));
    const teams = new Set(all.flatMap(({ teamIds }) => teamIds));
    return {
      ...fitted(input),
      personIds: input.personIds.filter((id) => known.has(id)),
      teamIds: input.teamIds.filter((id) => teams.has(id)),
    };
  }

  return {
    list: async (actor, key, { from, to }) => {
      const room = await enter(actor, key);
      if (!room) {
        return undefined;
      }
      const all = await meetings.list(room.projectId);
      const occurrences = all
        .flatMap((one) => occurrencesOf(one, from, to))
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      return { meetings: all.map((one) => toMeeting(one, room.all)), occurrences };
    },
    create: async (actor, key, input) => {
      const room = await enter(actor, key);
      if (!room) {
        return undefined;
      }
      const id = await meetings.create(room.projectId, checked(input, room.all), actor.id);
      const made = await meetings.find(room.projectId, id);
      if (!made) {
        return undefined;
      }
      await tell(idsOf(made, room.all), id, actor.id, "invited");
      return toMeeting(made, room.all);
    },
    update: async (actor, key, id, input) => {
      const room = await locate(actor, key, id);
      if (!room) {
        return undefined;
      }
      const next = checked(input, room.all);
      await meetings.update(id, next, daysOf(next) === daysOf(room.found));
      const saved = await meetings.find(room.projectId, id);
      if (!saved) {
        return undefined;
      }
      const before = new Set(idsOf(room.found, room.all));
      const now = idsOf(saved, room.all);
      const isNew = now.filter((one) => !before.has(one));
      await tell(isNew, id, actor.id, "invited");
      await tell(
        now.filter((one) => before.has(one)),
        id,
        actor.id,
        "changed",
      );
      return toMeeting(saved, room.all);
    },
    cancel: async (actor, key, id) => {
      const room = await locate(actor, key, id);
      if (!room) {
        return false;
      }
      await meetings.cancel(id, new Date());
      await tell(idsOf(room.found, room.all), id, actor.id, "cancelled");
      return true;
    },
    change: async (actor, key, id, day, change) => {
      const room = await locate(actor, key, id);
      if (!room || !meetingDays(room.found, day, day).includes(day)) {
        return false;
      }
      if (!change) {
        await meetings.restore(id, day);
      } else if ("cancelled" in change) {
        await meetings.change(id, { day, date: null, time: null });
      } else {
        await meetings.change(id, { day, ...change });
      }
      await tell(idsOf(room.found, room.all), id, actor.id, "changed");
      return true;
    },
  };
}
