import {
  changeCalendarFeedSchema,
  changeOccurrenceSchema,
  planningRangeSchema,
  saveMeetingSchema,
} from "@devidian/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { CalendarFeedService } from "./calendar-feed.service.js";
import type { MeetingsService } from "./meetings.service.js";

interface KeyParams {
  Params: { key: string };
}

interface MeetingParams {
  Params: { key: string; id: string };
}

interface DayParams {
  Params: { key: string; id: string; day: string };
}

interface MeetingRoutesParts {
  meetings: MeetingsService;
  calendarFeed: CalendarFeedService;
  auth: Auth;
}

const uuid = z.uuid();
const isoDay = z.iso.date();

function notFound(reply: FastifyReply) {
  return reply.code(404).send({ message: "Meeting not found" });
}

export function registerMeetingsRoutes(app: FastifyInstance, parts: MeetingRoutesParts) {
  const { meetings, calendarFeed, auth } = parts;
  const membersOnly = { preHandler: requireRole(auth, ["owner", "admin", "member"]) };
  const path = "/api/projects/:key/meetings";
  const isId = (id: string) => uuid.safeParse(id).success;

  app.get<KeyParams>(path, membersOnly, async (request, reply) => {
    const range = planningRangeSchema.safeParse(request.query);
    if (!range.success) {
      return reply.code(400).send({ message: z.prettifyError(range.error) });
    }
    const found = await meetings.list(signedInUser(request), request.params.key, range.data);
    return found ?? notFound(reply);
  });

  app.post<KeyParams>(path, membersOnly, async (request, reply) => {
    const body = saveMeetingSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const made = await meetings.create(signedInUser(request), request.params.key, body.data);
    if (!made) {
      return notFound(reply);
    }
    return reply.code(201).send(made);
  });

  app.put<MeetingParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    const body = saveMeetingSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const saved = isId(id) && (await meetings.update(signedInUser(request), key, id, body.data));
    if (!saved) {
      return notFound(reply);
    }
    return saved;
  });

  app.delete<MeetingParams>(`${path}/:id`, membersOnly, async (request, reply) => {
    const { key, id } = request.params;
    if (!isId(id) || !(await meetings.cancel(signedInUser(request), key, id))) {
      return notFound(reply);
    }
    return reply.code(204).send();
  });

  app.put<DayParams>(`${path}/:id/days/:day`, membersOnly, async (request, reply) => {
    const { key, id, day } = request.params;
    const body = changeOccurrenceSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    const valid = isId(id) && isoDay.safeParse(day).success;
    if (!valid || !(await meetings.change(signedInUser(request), key, id, day, body.data))) {
      return notFound(reply);
    }
    return reply.code(204).send();
  });

  app.delete<DayParams>(`${path}/:id/days/:day`, membersOnly, async (request, reply) => {
    const { key, id, day } = request.params;
    const valid = isId(id) && isoDay.safeParse(day).success;
    if (!valid || !(await meetings.change(signedInUser(request), key, id, day, null))) {
      return notFound(reply);
    }
    return reply.code(204).send();
  });

  app.get("/api/calendar-feed", membersOnly, (request) => calendarFeed.get(signedInUser(request)));

  app.post("/api/calendar-feed", membersOnly, (request) =>
    calendarFeed.renew(signedInUser(request)),
  );

  app.patch("/api/calendar-feed", membersOnly, async (request, reply) => {
    const body = changeCalendarFeedSchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    return calendarFeed.setTasks(signedInUser(request), body.data.tasks);
  });

  app.delete("/api/calendar-feed", membersOnly, async (request, reply) => {
    await calendarFeed.remove(signedInUser(request));
    return reply.code(204).send();
  });

  // Calendars can't sign in, so knowing the link is enough.
  app.get<{ Params: { file: string } }>("/api/calendar/:file", async (request, reply) => {
    const token = /^([\w-]{43})\.ics$/.exec(request.params.file)?.[1];
    const ics = token && (await calendarFeed.read(token));
    if (!ics) {
      return reply.code(404).send({ message: "This link doesn't work anymore" });
    }
    return reply
      .header("content-type", "text/calendar; charset=utf-8")
      .header("cache-control", "private, max-age=300")
      .send(ics);
  });
}
