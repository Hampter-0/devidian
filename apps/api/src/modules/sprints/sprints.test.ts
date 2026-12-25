import type { Sprint, Story, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const SPRINTS = "/api/projects/DEV/sprints";
const TASKS = "/api/projects/DEV/tasks";
const DAYS = { startDate: "2027-01-04", endDate: "2027-01-15" };

let server: Server;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addSprint(input: object = {}, url = SPRINTS) {
  return (await call(jane, "POST", url, input)).json<Sprint>();
}

async function addTask(title: string, input: object = {}) {
  return (await call(jane, "POST", TASKS, { title, ...input })).json<Task>();
}

async function change(task: Task, changes: object) {
  return call(jane, "PATCH", `${TASKS}/${String(task.number)}`, changes);
}

async function sprintOf(task: Task) {
  const tasks = (await call(jane, "GET", TASKS)).json<Task[]>();
  return tasks.find(({ id }) => id === task.id)?.sprint?.name;
}

function start(sprint: Sprint, days = DAYS) {
  return call(jane, "POST", `${SPRINTS}/${sprint.id}/start`, days);
}

function complete(sprint: Sprint, moveTo: string | null = null) {
  return call(jane, "POST", `${SPRINTS}/${sprint.id}/complete`, { moveTo });
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "POST", "/api/projects", { name: "Website", key: "WEB", color: "#7c5cff" });
});

afterEach(async () => {
  await server.app.close();
});

describe("sprints", () => {
  it("numbers new sprints and changes them", async () => {
    const first = await addSprint();
    const second = await addSprint({ goal: "Feed the hampter", ...DAYS });
    expect(first).toMatchObject({ name: "Sprint 1", state: "planned", startDate: null });
    expect(second).toMatchObject({ name: "Sprint 2", goal: "Feed the hampter", ...DAYS });

    const url = `${SPRINTS}/${second.id}`;
    const renamed = await call(jane, "PATCH", url, { name: "Launch" });
    expect(renamed.json<Sprint>()).toMatchObject({ name: "Launch", ...DAYS });
    const early = await call(jane, "PATCH", url, { endDate: "2027-01-01" });
    expect(early.statusCode).toBe(400);
  });

  it("runs one sprint at a time", async () => {
    const first = await addSprint();
    const second = await addSprint();
    expect((await complete(first)).statusCode).toBe(409);
    expect((await start(first)).json<Sprint>()).toMatchObject({ state: "active", ...DAYS });
    expect((await start(first)).statusCode).toBe(409);
    expect((await start(second)).statusCode).toBe(409);
    expect(
      (await call(jane, "PATCH", `${SPRINTS}/${first.id}`, { endDate: null })).statusCode,
    ).toBe(400);
    expect((await complete(first)).json<Sprint>().state).toBe("completed");
    expect((await start(second)).statusCode).toBe(200);
    const list = (await call(jane, "GET", SPRINTS)).json<Sprint[]>();
    expect(list.map(({ name }) => name)).toEqual(["Sprint 2", "Sprint 1"]);
  });

  it("moves open tasks on when it is completed and keeps the done ones", async () => {
    const first = await addSprint();
    const second = await addSprint();
    const done = await addTask("Clean the cage", { sprintId: first.id });
    const open = await addTask("Buy a wheel", { sprintId: first.id });
    await change(done, { completed: true });
    await start(first);
    expect((await complete(first, first.id)).statusCode).toBe(400);
    expect((await complete(first, second.id)).statusCode).toBe(200);
    expect([await sprintOf(done), await sprintOf(open)]).toEqual(["Sprint 1", "Sprint 2"]);
    const stories = (await call(jane, "GET", `/api/tasks/${open.id}/stories`)).json<Story[]>();
    expect(stories.at(-1)).toMatchObject({ kind: "sprint", text: "Sprint 2" });
    // Work that turns out not to be done goes back to the backlog.
    expect((await change(done, { completed: false })).json<Task>().sprint).toBeNull();
    // A completed sprint takes no new tasks.
    expect((await change(open, { sprintId: first.id })).statusCode).toBe(400);
  });

  it("puts its tasks back in the backlog when it is deleted", async () => {
    const sprint = await addSprint();
    const task = await addTask("Buy a wheel", { sprintId: sprint.id });
    expect((await call(jane, "DELETE", `${SPRINTS}/${sprint.id}`)).statusCode).toBe(204);
    expect(await sprintOf(task)).toBeUndefined();
  });

  it("hides sprints of a private project", async () => {
    const sprint = await addSprint();
    expect((await call(hampter, "GET", SPRINTS)).statusCode).toBe(404);
    expect((await call(hampter, "DELETE", `${SPRINTS}/${sprint.id}`)).statusCode).toBe(404);
  });
});

describe("the sprint of a task", () => {
  it("adds a task to the current sprint, or the backlog without one", async () => {
    expect((await addTask("First", { sprintId: "current" })).sprint).toBeNull();
    await start(await addSprint());
    const second = await addTask("Second", { sprintId: "current" });
    expect(second.sprint).toMatchObject({ name: "Sprint 1", state: "active" });
  });

  it("only takes sprints of its own project", async () => {
    const other = await addSprint({}, "/api/projects/WEB/sprints");
    const task = await addTask("Buy a wheel");
    expect((await change(task, { sprintId: other.id })).statusCode).toBe(400);
    const added = await call(jane, "POST", TASKS, { title: "Feed", sprintId: other.id });
    expect(added.statusCode).toBe(400);
  });

  it("goes along with a copy, but not with a move or under another task", async () => {
    const sprint = await addSprint();
    const task = await addTask("Buy a wheel", { sprintId: sprint.id });
    const parent = await addTask("Set up the cage");
    const url = `/api/tasks/${task.id}/duplicate`;
    const copy = (await call(jane, "POST", url, { title: "Buy hay", include: [] })).json<Task>();
    expect(copy.sprint?.id).toBe(sprint.id);
    expect((await change(copy, { parentId: parent.id })).json<Task>().sprint).toBeNull();
    await call(jane, "PUT", `/api/tasks/${task.id}/projects/WEB`, {});
    await call(jane, "DELETE", `/api/tasks/${task.id}/projects/DEV`);
    const web = (await call(jane, "GET", "/api/projects/WEB/tasks")).json<Task[]>();
    expect(web).toMatchObject([{ title: "Buy a wheel", sprint: null }]);
  });

  it("keeps what was planned when it started", async () => {
    const sprint = await addSprint({ name: "Sprint 1" });
    expect(sprint.planned).toBeNull();
    for (const estimate of [3, 5, null]) {
      const task = await addTask("Hay");
      await change(task, { sprintId: sprint.id, estimate });
    }
    const started = (await start(sprint)).json<Sprint>();
    expect(started.planned).toEqual({ tasks: 3, points: 8 });
    await change(await addTask("More"), { sprintId: sprint.id, estimate: 13 });
    expect((await complete(sprint)).json<Sprint>().planned).toEqual({ tasks: 3, points: 8 });
  });
});
