import type { InboxNotification, Sprint, Task, Team } from "@devidian/shared";
import { eq, user } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
} from "../../testing/notifications-fixture.js";

const SPRINTS = "/api/projects/DEV/sprints";

let world: NotificationsFixture;
let sprint: Sprint;

async function pass(from: string, to: string) {
  await world.services.reminders.run(new Date(from));
  await world.services.reminders.run(new Date(to));
}

const weekBefore = () => pass("2027-01-13T07:59:00Z", "2027-01-13T08:00:00Z");
const dayBefore = () => pass("2027-01-19T07:59:00Z", "2027-01-19T08:00:00Z");

async function told(actor = world.john): Promise<InboxNotification[]> {
  return (await world.inbox(actor)).filter(({ kind }) => kind === "sprint");
}

const change = (method: "PATCH" | "POST", path: string, body: object) =>
  world.call(world.jane, method, `${SPRINTS}/${sprint.id}${path}`, body);

beforeEach(async () => {
  world = await notificationsFixture();
  sprint = (await world.call(world.jane, "POST", SPRINTS, { name: "Sprint 1" })).json<Sprint>();
  await change("POST", "/start", { startDate: "2027-01-04", endDate: "2027-01-20" });
});

afterEach(async () => {
  await world.app.close();
});

describe("reminders of a sprint", () => {
  it("come a week and a day before it ends, to everyone in the project", async () => {
    const task = await world.addTask("Buy hay");
    await world.change(world.jane, task, { sprintId: sprint.id });
    await weekBefore();
    expect(await told()).toMatchObject([
      {
        actor: null,
        task: null,
        sprint: {
          id: sprint.id,
          name: "Sprint 1",
          endDate: "2027-01-20",
          state: "active",
          projectKey: "DEV",
          projectName: "Devidian",
          openTasks: 1,
        },
      },
    ]);
    expect(await told(world.jane)).toHaveLength(1);
    await world.services.reminders.run(new Date("2027-01-15T08:00:00Z"));
    expect(await told()).toHaveLength(1);

    // The last one takes the place of the one before it, unless that was read.
    const [first] = await told();
    await dayBefore();
    const [second, ...more] = await told();
    expect(more).toEqual([]);
    expect(second?.id).not.toBe(first?.id);
  });

  it("follow the end date, and only an active sprint of a project in use", async () => {
    await change("PATCH", "", { endDate: "2027-01-22" });
    await dayBefore();
    expect(await told()).toEqual([]);
    await change("PATCH", "", { endDate: "2027-01-20" });
    await world.call(world.jane, "PATCH", "/api/projects/DEV", { archived: true });
    await dayBefore();
    expect(await told()).toEqual([]);
    await world.call(world.jane, "PATCH", "/api/projects/DEV", { archived: false });
    await change("POST", "/complete", { moveTo: null });
    await dayBefore();
    expect(await told()).toEqual([]);
  });

  it("reach people through their team, once, and nobody else", async () => {
    const hampter = await addUser(world, "Hampter", "member");
    // Without one it is the time zone of the server.
    await world.db
      .update(user)
      .set({ timezone: "Europe/Amsterdam" })
      .where(eq(user.id, hampter.id));
    const other = await addUser(world, "Hampter Outside", "member");
    const team = (
      await world.call(world.jane, "POST", "/api/teams", { name: "Care" })
    ).json<Team>();
    const userIds = [hampter.id, world.john.id];
    await world.call(world.jane, "PUT", `/api/teams/${team.id}/members`, { userIds });
    const access = { memberIds: [world.jane.id, world.john.id], teamIds: [team.id] };
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", access);
    await dayBefore();
    expect(await told(hampter)).toHaveLength(1);
    expect(await told()).toHaveLength(1);
    expect(await told(other)).toEqual([]);
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", {
      memberIds: [world.jane.id],
    });
    expect(await told()).toEqual([]);
    const unread = await world.call(world.john, "GET", "/api/inbox/unread");
    expect(unread.json<{ count: number }>().count).toBe(0);
  });

  it("follow what someone chose: when, where and whether", async () => {
    await world.settings(world.john, {
      reminderTime: "14:30",
      channels: { sprint: { app: true, email: false } },
    });
    await world.settings(world.jane, { channels: { sprint: { app: false, email: false } } });
    await dayBefore();
    expect(await told()).toEqual([]);
    await world.services.reminders.run(new Date("2027-01-19T13:30:00Z"));
    expect(await told()).toHaveLength(1);
    await world.sendMail(new Date("2027-01-19T13:31:00Z"));
    expect(world.emails).toEqual([]);
    expect(await told(world.jane)).toEqual([]);
  });

  it("go out by email with a link to the sprint, unless it was completed by then", async () => {
    await world.settings(world.jane, { email: false });
    await dayBefore();
    await world.sendMail(new Date("2027-01-19T08:01:00Z"));
    expect(world.emails).toHaveLength(1);
    const [email] = world.emails;
    expect(email?.subject).toBe("Sprint 1 in Devidian · Ends tomorrow, nothing left to do");
    expect(email?.html).toContain("/projects/DEV/sprints");
    expect(email?.html).toContain("Stop emails about sprints that end");

    world.emails.length = 0;
    await change("PATCH", "", { endDate: "2027-01-21" });
    await pass("2027-01-20T07:59:00Z", "2027-01-20T08:00:00Z");
    await change("POST", "/complete", { moveTo: null });
    await world.sendMail(new Date("2027-01-20T08:01:00Z"));
    expect(world.emails).toEqual([]);
  });

  it("don't get in the way of the reminders of tasks", async () => {
    await world.addTask("Feed the hampter", {
      dueDate: "2027-01-20",
      assigneeIds: [world.john.id],
    });
    await dayBefore();
    const items = (await world.inbox(world.john)).map(({ kind }) => kind);
    expect(items.sort()).toEqual(["assigned", "reminder", "sprint"]);
    expect(
      (await world.call(world.john, "GET", "/api/projects/DEV/tasks")).json<Task[]>(),
    ).toHaveLength(1);
  });
});
