import type { Mailer } from "../email/mailer.js";
import type { EmailBrand } from "../email/templates/layout.js";
import { meetingEmail } from "../email/templates/meeting.js";
import { clockIn } from "../notifications/clock.js";
import type { NotificationPeople, NotifiedPerson } from "../notifications/notification-people.js";
import { isQuiet } from "../notifications/quiet.js";
import { inviteIcs, type InviteMethod } from "./ics.js";
import type { MeetingInvitesRepository, SentInvite } from "./meeting-invites.repository.js";
import { toIcsMeeting } from "./meeting-rows.js";
import { invited, type ProjectPerson } from "./invited.js";
import type { MeetingsRepository, MeetingWithProject } from "./meetings.repository.js";
import { endOf } from "./occurrences.js";

export interface MeetingInvitesService {
  // Mails everyone whose calendar isn't as it should be: who came, who left, and what changed.
  run: (now?: Date) => Promise<void>;
}

interface InvitesParts {
  meetings: Pick<MeetingsRepository, "everywhere" | "people" | "cleanUp">;
  invites: MeetingInvitesRepository;
  people: Pick<NotificationPeople, "of">;
  mailer: Mailer;
  brand: () => Promise<EmailBrand>;
  // The address the emails come from, which calendars show as the organizer.
  from: string;
  onError: (error: unknown) => void;
}

// How long one that was called off stays, for the inboxes that tell about it.
const KEPT_FOR = 30 * 24 * 60 * 60 * 1000;

interface Outgoing {
  method: InviteMethod;
  meeting: MeetingWithProject;
  person: NotifiedPerson;
  sent: SentInvite | undefined;
}

// Who has to hear something: first those who aren't invited anymore, then who misses the last version.
function outgoingFor(
  meeting: MeetingWithProject,
  sent: SentInvite[],
  inProject: ProjectPerson[],
  known: Map<string, NotifiedPerson>,
): Outgoing[] {
  let wanted: string[] = [];
  if (!meeting.cancelledAt) {
    wanted = invited(meeting, inProject).map(({ id }) => id);
  }
  const off = sent
    .filter(({ userId }) => !wanted.includes(userId))
    .flatMap((invite): Outgoing[] => {
      const person = known.get(invite.userId);
      return (person && [{ method: "CANCEL", meeting, person, sent: invite }]) ?? [];
    });
  const on = wanted.flatMap((id): Outgoing[] => {
    const person = known.get(id);
    const before = sent.find(({ userId }) => userId === id);
    const wants = person?.channels(person.settings.channels.meeting).email;
    if (!person || !wants || (before && before.sequence >= meeting.sequence)) {
      return [];
    }
    return [{ method: "REQUEST", meeting, person, sent: before }];
  });
  return [...off, ...on];
}

export function createMeetingInvitesService(parts: InvitesParts): MeetingInvitesService {
  const { meetings, invites, people, mailer, onError } = parts;

  async function deliver({ method, meeting, person }: Outgoing, now: Date) {
    const brand = await parts.brand();
    const url = `${brand.appUrl}/projects/${meeting.projectKey}/planning`;
    const organizer = { name: brand.name, email: parts.from };
    const party = { organizer, attendee: { name: person.name, email: person.email } };
    const ics = inviteIcs(method, toIcsMeeting(meeting, url), party, now);
    const email = meetingEmail({
      brand,
      to: person.email,
      meeting,
      cancelled: method === "CANCEL",
      isUpdate: meeting.sequence > 0,
      timezone: person.timezone ?? meeting.timezone,
      url,
    });
    await mailer.send({ ...email, calendar: { method, content: ics } });
  }

  async function send(outgoing: Outgoing, now: Date) {
    const { method, meeting, person, sent } = outgoing;
    const invite = { meetingId: meeting.id, userId: person.id, sequence: meeting.sequence };
    let isMine: boolean;
    if (method === "CANCEL") {
      isMine = await invites.release(invite);
    } else {
      isMine = await invites.claim(invite);
    }
    if (!isMine) {
      return;
    }
    try {
      await deliver(outgoing, now);
    } catch (error) {
      onError(error);
      // The next round tries again.
      await invites.release(invite);
      if (sent) {
        await invites.put(sent);
      }
    }
  }

  return {
    run: async (now = new Date()) => {
      const all = (await meetings.everywhere(true)).filter((one) => {
        const end = endOf(one);
        return end === undefined || end > now;
      });
      const projectIds = [...new Set(all.map(({ projectId }) => projectId))];
      const inProjects = await meetings.people(projectIds);
      const sent = await invites.list();
      const ids = new Set([
        ...sent.map(({ userId }) => userId),
        ...[...inProjects.values()].flat().map(({ id }) => id),
      ]);
      const known = new Map((await people.of([...ids])).map((person) => [person.id, person]));
      const isAwake = (person: NotifiedPerson) =>
        !isQuiet(person.settings.quiet, clockIn(person.timezone, now));

      const outgoing = all.flatMap((meeting) => {
        const own = sent.filter(({ meetingId }) => meetingId === meeting.id);
        return outgoingFor(meeting, own, inProjects.get(meeting.projectId) ?? [], known);
      });
      for (const one of outgoing.filter(({ person }) => isAwake(person))) {
        await send(one, now);
      }
      await meetings.cleanUp(new Date(now.getTime() - KEPT_FOR));
    },
  };
}
