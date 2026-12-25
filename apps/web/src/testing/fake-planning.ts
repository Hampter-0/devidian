import {
  meetingDays,
  type CalendarFeed,
  type Meeting,
  type Person,
  type SaveMeetingInput,
} from "@devidian/shared";

export interface FakePlanningState {
  meetings: Meeting[];
  // The days that differ, by meeting and day; null for one that is skipped.
  meetingChanges: Record<string, { date: string; time: string } | null>;
  calendarFeed: CalendarFeed;
}

export function fakeMeeting(title: string, changes: Partial<Meeting> = {}): Meeting {
  return {
    id: crypto.randomUUID(),
    title,
    description: "",
    location: "",
    startDate: "2027-01-04",
    startTime: "10:00",
    minutes: 30,
    timezone: "UTC",
    repeat: null,
    untilDate: null,
    everyone: true,
    personIds: [],
    teamIds: [],
    people: [],
    ...changes,
  };
}

// Every clock is on UTC here.
function occurrencesOf(state: FakePlanningState, meeting: Meeting, from: string, to: string) {
  return meetingDays(meeting, from, to).flatMap((day) => {
    const change = state.meetingChanges[`${meeting.id}/${day}`];
    if (change === null) {
      return [];
    }
    const { date, time } = change ?? { date: day, time: meeting.startTime };
    const starts = new Date(`${date}T${time}:00Z`);
    const ends = new Date(starts.getTime() + meeting.minutes * 60_000);
    return {
      meetingId: meeting.id,
      day,
      startsAt: starts.toISOString(),
      endsAt: ends.toISOString(),
      moved: change !== undefined,
    };
  });
}

function planning(state: FakePlanningState, query: URLSearchParams) {
  const from = query.get("from") ?? "";
  const to = query.get("to") ?? "";
  const occurrences = state.meetings
    .flatMap((meeting) => occurrencesOf(state, meeting, from, to))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return Response.json({ meetings: state.meetings, occurrences });
}

function changeDay(state: FakePlanningState, key: string, method: string, body: unknown) {
  if (method === "DELETE") {
    Reflect.deleteProperty(state.meetingChanges, key);
    return new Response(null, { status: 204 });
  }
  const change = body as { cancelled: true } | { date: string; time: string };
  if ("cancelled" in change) {
    state.meetingChanges[key] = null;
  } else {
    state.meetingChanges[key] = change;
  }
  return new Response(null, { status: 204 });
}

// Handles /api/projects/:key/meetings, /:id and /:id/days/:day.
export function meetingsResponse(
  state: FakePlanningState,
  people: Person[],
  url: string,
  method: string,
  body: unknown,
) {
  const [path = "", query] = url.split("?");
  const [, , , , , id, , day] = path.split("/");
  if (method === "GET") {
    return planning(state, new URLSearchParams(query));
  }
  if (id && day) {
    return changeDay(state, `${id}/${day}`, method, body);
  }
  const others = state.meetings.filter((meeting) => meeting.id !== id);
  if (method === "DELETE") {
    state.meetings = others;
    return new Response(null, { status: 204 });
  }
  const input = body as SaveMeetingInput;
  const invited = people.filter((one) => input.everyone || input.personIds.includes(one.id));
  const saved = fakeMeeting(input.title, { ...input, people: invited });
  saved.id = id ?? saved.id;
  state.meetings = [...others, saved];
  return Response.json(saved);
}

export function calendarFeedResponse(
  state: FakePlanningState,
  url: string,
  method: string,
  body: unknown,
) {
  if (url !== "/api/calendar-feed") {
    return undefined;
  }
  if (method === "POST") {
    const url = `https://devidian.example.com/api/calendar/${crypto.randomUUID()}.ics`;
    state.calendarFeed = { ...state.calendarFeed, url };
  }
  if (method === "PATCH") {
    state.calendarFeed = { ...state.calendarFeed, ...(body as { tasks: boolean }) };
  }
  if (method === "DELETE") {
    state.calendarFeed = { url: null, tasks: false };
    return new Response(null, { status: 204 });
  }
  return Response.json(state.calendarFeed);
}
