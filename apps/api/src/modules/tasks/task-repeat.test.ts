import type { Task, TaskPage } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "PUT";

const TASKS = "/api/projects/DEV/tasks";

let server: Server;
let jane: TestUser;

async function call<Result>(method: Method, url: string, payload?: object) {
  const response = await server.app.inject({
    method,
    url,
    headers: { cookie: jane.cookie },
    payload,
  });
  expect(response.statusCode).toBeLessThan(300);
  return response.json<Result>();
}

function change(number: number, changes: object) {
  return call<Task>("PATCH", `${TASKS}/${String(number)}`, changes);
}

async function open() {
  return (await call<Task[]>("GET", `${TASKS}?filter=incomplete`)).filter(
    ({ parentId, completed }) => !parentId && !completed,
  );
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  await call("POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  for (const title of ["First", "Feed the hampter", "Last"]) {
    await call("POST", TASKS, { title });
  }
});

afterEach(async () => {
  await server.app.close();
});

describe("times and repeating", () => {
  it("keeps a time next to its day and drops both together", async () => {
    const dates = { startDate: "2031-05-05", startTime: "09:30", dueDate: "2031-05-06" };
    const set = await change(2, { ...dates, dueTime: "17:00", repeat: { kind: "daily" } });
    const cleared = await change(2, { dueDate: null });
    const timeOnly = await change(2, { dueTime: "12:00" });

    expect(set).toMatchObject({ ...dates, dueTime: "17:00", repeat: { kind: "daily" } });
    expect(cleared).toMatchObject({ dueTime: null, repeat: null, startTime: "09:30" });
    expect(timeOnly.dueTime).toBeNull();
  });

  it("refuses a time or a rule that makes no sense", async () => {
    for (const payload of [{ dueTime: "25:00" }, { repeat: { kind: "weekly", days: [] } }]) {
      const url = `${TASKS}/2`;
      const headers = { cookie: jane.cookie };
      const response = await server.app.inject({ method: "PATCH", url, headers, payload });
      expect(response.statusCode).toBe(400);
    }
  });

  it("leaves an open copy with the next dates in its place once completed", async () => {
    const task = await change(2, {
      startDate: "2031-05-05",
      dueDate: "2031-05-06",
      dueTime: "17:00",
      description: "Two scoops",
      assigneeIds: [jane.id],
      repeat: { kind: "weekly", days: [1] },
    });
    const subtask = await call<Task>("POST", TASKS, { title: "Clean", parentId: task.id });
    await change(subtask.number, { dueDate: "2031-05-05", completed: true });

    const completed = await change(2, { completed: true });

    expect(completed).toMatchObject({ completed: true, repeat: null, dueDate: "2031-05-06" });
    const tasks = await open();
    expect(tasks.map(({ title }) => title)).toEqual(["First", "Feed the hampter", "Last"]);
    const next = tasks.find(({ dueDate }) => dueDate);
    expect(next).toMatchObject({
      startDate: "2031-05-12",
      dueDate: "2031-05-13",
      dueTime: "17:00",
      description: "Two scoops",
      repeat: { kind: "weekly", days: [1] },
    });
    expect(next?.assignees.map(({ id }) => id)).toEqual([jane.id]);
    const page = await call<TaskPage>("GET", `${TASKS}/${String(next?.number)}`);
    expect(page.subtasks).toMatchObject([
      { title: "Clean", completed: false, dueDate: "2031-05-12" },
    ]);
  });

  it("comes back only once, also when it is opened and completed again", async () => {
    await change(2, { dueDate: "2031-05-06", repeat: { kind: "daily" } });
    await change(2, { completed: true });
    await change(2, { completed: false });
    await change(2, { completed: true });

    expect(await open()).toHaveLength(3);
  });

  it("copies the dates, time and rule along when a task is duplicated", async () => {
    const repeat = { kind: "custom", unit: "month", every: 2, day: "last" };
    const task = await change(2, { dueDate: "2031-05-31", dueTime: "08:00", repeat });
    const copy = await call<Task>("POST", `/api/tasks/${task.id}/duplicate`, {
      title: "Copy",
      include: ["dates"],
    });

    expect(copy).toMatchObject({ dueDate: "2031-05-31", dueTime: "08:00", repeat });
  });
});
