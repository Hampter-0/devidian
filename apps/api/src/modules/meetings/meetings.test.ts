import type { CalendarFeed, Meeting, Planning, SaveMeetingInput, Team } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const URL = "/api/projects/DEV/meetings";
const NOW = new Date("2027-01-04T12:00:00Z");

let world: NotificationsFixture;

const standup: SaveMeetingInput = {
  title: "Standup",
  description: "",
  location: "",
  startDate: "2027-01-02",
  startTime: "11:00",
  minutes: 15,
  timezone: "Europe/Amsterdam",
  repeat: { kind: "weekly", days: [0, 1, 2, 3, 4] },
  untilDate: null,
  everyone: true,
  personIds: [],
  teamIds: [],
};

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const create = async (changes: Partial<SaveMeetingInput> = {}) =>
  (await world.call(world.jane, "POST", URL, { ...standup, ...changes })).json<Meeting>();
const save = (id: string, changes: Partial<SaveMeetingInput>) =>
  world.call(world.jane, "PUT", `${URL}/${id}`, { ...standup, ...changes });
const planning = async (from: string, to: string, actor: TestUser = world.jane) =>
  (await world.call(actor, "GET", `${URL}?from=${from}&to=${to}`)).json<Planning>();
const news = async (actor: TestUser) =>
  (await world.inbox(actor)).filter(({ kind }) => kind === "meeting").map(({ text }) => text);

async function mails(now = NOW) {
  world.emails.length = 0;
  await world.services.meetingInvites.run(now);
  return world.emails.map(({ to, subject, calendar }) => [to, subject, calendar?.method]).sort();
}

describe("the meetings of a project", () => {
  it("come back on their days, and one can be moved or called off", async () => {
    const made = await create();
    expect(made).toMatchObject({ startDate: "2027-01-04", people: [{ name: "Jane Doe" }, {}] });
    const day = `${URL}/${made.id}/days`;
    await world.call(world.jane, "PUT", `${day}/2027-01-05`, { cancelled: true });
    const moved = { date: "2027-01-06", time: "15:00" };
    await world.call(world.jane, "PUT", `${day}/2027-01-06`, moved);
    const { occurrences } = await planning("2027-01-01", "2027-01-08", world.john);
    expect(occurrences.map((one) => [one.day, one.startsAt.slice(0, 16), one.moved])).toEqual([
      ["2027-01-04", "2027-01-04T10:00", false],
      ["2027-01-06", "2027-01-06T14:00", true],
      ["2027-01-07", "2027-01-07T10:00", false],
      ["2027-01-08", "2027-01-08T10:00", false],
    ]);
    const wrong = await world.call(world.jane, "PUT", `${day}/2027-01-09`, { cancelled: true });
    expect(wrong.statusCode).toBe(404);
    await world.call(world.jane, "DELETE", `${day}/2027-01-05`);
    expect((await planning("2027-01-05", "2027-01-05")).occurrences).toHaveLength(1);
    await save(made.id, { startTime: "12:00", startDate: made.startDate });
    expect(
      (await planning("2027-01-04", "2027-01-08")).occurrences.every((one) => !one.moved),
    ).toBe(true);
  });

  it("are for the people and teams that were picked, as long as they are in the project", async () => {
    const hampter = await addUser(world, "Hampter", "member");
    const team = (
      await world.call(world.jane, "POST", "/api/teams", { name: "Care" })
    ).json<Team>();
    const userIds = [hampter.id];
    await world.call(world.jane, "PUT", `/api/teams/${team.id}/members`, { userIds });
    const access = { memberIds: [world.jane.id, world.john.id], teamIds: [team.id] };
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", access);
    const outsider = await addUser(world, "Outside", "member");
    const made = await create({
      everyone: false,
      personIds: [world.john.id, outsider.id],
      teamIds: [team.id],
    });
    expect(made.people.map(({ name }) => name)).toEqual(["Hampter", "John Doe"]);
    expect(made.personIds).toEqual([world.john.id]);
    expect(await news(hampter)).toEqual(["invited"]);
    expect(
      (await world.call(outsider, "GET", `${URL}?from=2027-01-01&to=2027-01-02`)).statusCode,
    ).toBe(404);
  });

  it("refuse times that can't be", async () => {
    for (const changes of [
      { timezone: "Cage/Wheel" },
      { untilDate: "2026-01-01" },
      { repeat: { kind: "periodically", after: 3 } },
      { minutes: 0 },
    ]) {
      const sent = await world.call(world.jane, "POST", URL, { ...standup, ...changes });
      expect(sent.statusCode).toBe(400);
    }
    const range = await world.call(world.jane, "GET", `${URL}?from=2027-01-01&to=2029-01-01`);
    expect(range.statusCode).toBe(400);
  });
});

describe("the invitations of a meeting", () => {
  it("go out once, again when it changes, and tell when it is off", async () => {
    const { jane, john } = world;
    const made = await create();
    expect(await mails()).toEqual([
      [jane.email, "Invitation: Standup", "REQUEST"],
      [john.email, "Invitation: Standup", "REQUEST"],
    ]);
    const [mail] = world.emails;
    expect(mail?.text).toContain("Monday, 4 January 2027 at 11:00 – 11:15 (Europe/Amsterdam)");
    expect(mail?.text).toContain("Every weekday");
    expect(mail?.calendar?.content).toContain("RRULE:FREQ=WEEKLY");
    expect(await mails()).toEqual([]);
    expect(await news(john)).toEqual(["invited"]);
    expect(await news(jane)).toEqual([]);

    await save(made.id, { everyone: false, personIds: [john.id], startTime: "12:00" });
    expect(await mails()).toEqual([
      [jane.email, "Cancelled: Standup", "CANCEL"],
      [john.email, "Updated: Standup", "REQUEST"],
    ]);
    expect(await news(john)).toEqual(["changed"]);

    await world.call(jane, "DELETE", `${URL}/${made.id}`);
    expect((await planning("2027-01-04", "2027-01-08")).meetings).toEqual([]);
    expect(await mails()).toEqual([[john.email, "Cancelled: Standup", "CANCEL"]]);
    expect(await mails()).toEqual([]);
    expect((await world.inbox(john))[0]?.meeting).toMatchObject({ cancelled: true });
  });

  it("follow who is in the project", async () => {
    await create();
    await mails();
    const memberIds = [world.jane.id];
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", { memberIds });
    expect(await mails()).toEqual([[world.john.email, "Cancelled: Standup", "CANCEL"]]);
    expect(await news(world.john)).toEqual([]);
  });

  it("wait for the end of quiet hours, and skip who doesn't want them", async () => {
    const { jane, john } = world;
    const quiet = { hours: true, from: "12:00", until: "14:00", daysOff: [] };
    await world.settings(john, { quiet });
    await world.settings(jane, { channels: { meeting: { app: true, email: false } } });
    await create();
    expect(await mails()).toEqual([]);
    expect(await mails(new Date("2027-01-04T13:30:00Z"))).toHaveLength(1);
  });

  it("aren't sent for a meeting that is over", async () => {
    await create({ repeat: null, startDate: "2027-01-03" });
    expect(await mails()).toEqual([]);
  });

  it("are tried again when sending fails", async () => {
    await create({ everyone: false, personIds: [world.john.id] });
    const send = world.emails.push.bind(world.emails);
    world.emails.push = () => {
      throw new Error("no connection");
    };
    await world.services.meetingInvites.run(NOW);
    world.emails.push = send;
    expect(await mails()).toHaveLength(1);
  });
});

describe("the calendar link", () => {
  const feed = async (method: "GET" | "POST" | "PATCH" | "DELETE", body?: object) =>
    world.call(world.john, method, "/api/calendar-feed", body);
  const read = (url: string | null) =>
    world.app.inject({ url: (url ?? "").replace(/^https?:\/\/[^/]+/, "") });

  it("gives your meetings and tasks to whoever has it, until it is renewed", async () => {
    expect((await feed("GET")).json<CalendarFeed>()).toEqual({ url: null, tasks: false });
    const { url } = (await feed("POST")).json<CalendarFeed>();
    await create();
    await create({ title: "Only Jane", everyone: false, personIds: [world.jane.id] });
    await world.addTask("Buy hay", { dueDate: "2027-01-08", assigneeIds: [world.john.id] });
    const first = await read(url);
    expect(first.headers["content-type"]).toContain("text/calendar");
    expect(first.body).toContain("SUMMARY:Standup");
    expect(first.body).not.toContain("Only Jane");
    expect(first.body).not.toContain("Buy hay");
    await feed("PATCH", { tasks: true });
    expect((await read(url)).body).toContain("SUMMARY:Buy hay");

    const renewed = (await feed("POST")).json<CalendarFeed>();
    expect(renewed.tasks).toBe(true);
    expect((await read(url)).statusCode).toBe(404);
    expect((await read(renewed.url)).statusCode).toBe(200);
    await feed("DELETE");
    expect((await read(renewed.url)).statusCode).toBe(404);
  });
});
