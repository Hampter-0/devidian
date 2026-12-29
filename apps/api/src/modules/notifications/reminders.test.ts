import type { ReminderMoment, Task, TaskReminders } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
} from "../../testing/notifications-fixture.js";

let fixture: NotificationsFixture;
let task: Task;

const both = { app: true, email: true, push: true };
const dayBefore: ReminderMoment = { amount: 1, unit: "days", after: false, ...both };
const weekBefore: ReminderMoment = { amount: 1, unit: "weeks", after: false, ...both };

// Two rounds, as a reminder comes when its moment is between them.
async function pass(from: string, to: string) {
  await fixture.services.reminders.run(new Date(from));
  await fixture.services.reminders.run(new Date(to));
}

async function reminders(actor = fixture.john) {
  return (await fixture.inbox(actor)).filter(({ kind }) => kind === "reminder");
}

beforeEach(async () => {
  fixture = await notificationsFixture();
  task = await fixture.addTask("Feed the hampter", {
    dueDate: "2027-01-20",
    assigneeIds: [fixture.john.id],
  });
});

afterEach(async () => {
  await fixture.app.close();
});

const url = () => `/api/tasks/${task.id}/reminders`;

describe("reminders", () => {
  it("come once at your usual moments, for your own tasks", async () => {
    await pass("2027-01-19T07:59:00Z", "2027-01-19T08:00:00Z");
    await fixture.services.reminders.run(new Date("2027-01-19T08:01:00Z"));
    expect(await reminders()).toMatchObject([{ actor: null, task: { title: task.title } }]);
    expect(await reminders(fixture.jane)).toEqual([]);
  });

  it("come at the time you choose", async () => {
    await fixture.settings(fixture.john, { reminderTime: "14:30", reminders: [weekBefore] });
    await pass("2027-01-13T08:00:00Z", "2027-01-13T13:29:00Z");
    expect(await reminders()).toEqual([]);
    await fixture.services.reminders.run(new Date("2027-01-13T13:30:00Z"));
    expect(await reminders()).toHaveLength(1);
  });

  it("move along with the date and stop when the task is done", async () => {
    await fixture.change(fixture.jane, task, { dueDate: "2027-01-25" });
    await pass("2027-01-19T07:00:00Z", "2027-01-19T09:00:00Z");
    expect(await reminders()).toEqual([]);
    await fixture.change(fixture.john, task, { completed: true });
    await pass("2027-01-24T07:00:00Z", "2027-01-24T09:00:00Z");
    expect(await reminders()).toEqual([]);
  });

  it("don't come late when the moment had passed already", async () => {
    await fixture.services.reminders.run(new Date("2027-01-19T10:00:00Z"));
    await fixture.addTask("Clean the cage", {
      dueDate: "2027-01-20",
      assigneeIds: [fixture.john.id],
    });
    await fixture.services.reminders.run(new Date("2027-01-19T10:01:00Z"));
    expect(await reminders()).toEqual([]);
  });

  it("are caught up on after the server was off", async () => {
    await pass("2027-01-18T20:00:00Z", "2027-01-19T12:00:00Z");
    expect(await reminders()).toHaveLength(1);
  });

  it("can be different for one task, also when it isn't yours", async () => {
    const { john, jane, call } = fixture;
    const usual = (await call(john, "GET", url())).json<TaskReminders>();
    expect(usual).toMatchObject({ own: false, time: "09:00", mail: true });
    expect(usual.moments).toHaveLength(2);
    const mine = (await call(jane, "GET", url())).json<TaskReminders>();
    expect(mine).toMatchObject({ own: false, moments: [] });

    await call(john, "PUT", url(), { moments: [] });
    await call(jane, "PUT", url(), { moments: [dayBefore] });
    await pass("2027-01-19T07:00:00Z", "2027-01-19T09:00:00Z");
    expect(await reminders(john)).toEqual([]);
    expect(await reminders(jane)).toHaveLength(1);

    const reset = (await call(john, "DELETE", url())).json<TaskReminders>();
    expect(reset).toEqual(usual);
  });

  it("stay on a repeating task", async () => {
    const { john, call, change } = fixture;
    await call(john, "PUT", url(), { moments: [weekBefore] });
    await change(john, task, { repeat: { kind: "daily" } });
    await change(john, task, { completed: true });
    const tasks = (await call(john, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    const next = tasks.find((one) => one.title === task.title && !one.completed);
    const found = await call(john, "GET", `/api/tasks/${next?.id ?? ""}/reminders`);
    expect(found.json<TaskReminders>()).toMatchObject({ own: true, moments: [weekBefore] });
  });

  it("refuse the same moment twice and tasks you can't open", async () => {
    const { john, jane, call } = fixture;
    const twice = await call(john, "PUT", url(), { moments: [dayBefore, dayBefore] });
    expect(twice.statusCode).toBe(400);
    await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id] });
    expect((await call(john, "GET", url())).statusCode).toBe(404);
    await pass("2027-01-19T07:00:00Z", "2027-01-19T09:00:00Z");
    await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id, john.id] });
    expect(await reminders(john)).toEqual([]);
  });
});
