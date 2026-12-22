import type { MyTasks, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "PUT";

let server: Server;
let jane: TestUser;
let john: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addTask(key: string, title: string, changes: object) {
  const created = await call(jane, "POST", `/api/projects/${key}/tasks`, { title });
  const { number } = created.json<{ number: number }>();
  await call(jane, "PATCH", `/api/projects/${key}/tasks/${String(number)}`, changes);
}

async function mine(actor: TestUser, filter = "all") {
  const { tasks } = (await call(actor, "GET", `/api/my-tasks?filter=${filter}`)).json<MyTasks>();
  return tasks;
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  john = await addUser(server, "John Doe", "member");
  for (const [name, key] of [
    ["Devidian", "DEV"],
    ["Website", "WEB"],
  ]) {
    await call(jane, "POST", "/api/projects", { name, key, color: "#7c5cff" });
    await call(jane, "PUT", `/api/projects/${String(key)}/access`, {
      memberIds: [jane.id, john.id],
    });
  }
});

afterEach(async () => {
  await server.app.close();
});

describe("my tasks", () => {
  it("lists the tasks assigned to you across projects, soonest due first", async () => {
    await addTask("DEV", "Write the setup guide", {
      assigneeIds: [jane.id],
      dueDate: "2027-01-20",
    });
    await addTask("WEB", "Add a logo", { assigneeIds: [jane.id], dueDate: "2027-01-05" });
    await addTask("DEV", "Pick a font", { assigneeIds: [jane.id] });
    await addTask("DEV", "Fix the login typo", { assigneeIds: [john.id] });

    const tasks = await mine(jane);
    expect(tasks.map((task) => task.title)).toEqual([
      "Add a logo",
      "Write the setup guide",
      "Pick a font",
    ]);
    expect(tasks[0]?.projects).toEqual([
      { key: "WEB", name: "Website", color: "#7c5cff", sectionId: null },
    ]);
    expect((await mine(john)).map((task) => task.title)).toEqual(["Fix the login typo"]);
  });

  it("leaves out completed tasks when asked and tasks in projects you can't see or archived", async () => {
    await addTask("DEV", "Write the setup guide", { assigneeIds: [john.id], completed: true });
    await addTask("WEB", "Add a logo", { assigneeIds: [john.id] });
    expect(await mine(john, "incomplete")).toHaveLength(1);

    await call(jane, "PUT", "/api/projects/WEB/access", { memberIds: [jane.id] });
    await call(jane, "PATCH", "/api/projects/DEV", { archived: true });
    expect(await mine(john)).toEqual([]);
  });

  it("keeps personal tasks to yourself and out of the project list", async () => {
    const { personalKey } = (await call(jane, "GET", "/api/my-tasks")).json<MyTasks>();
    const created = await call(jane, "POST", `/api/projects/${personalKey}/tasks`, {
      title: "Buy a new keyboard",
    });
    expect(created.json<Task>().projectKey).toBe(personalKey);

    expect((await mine(jane)).map((task) => task.title)).toEqual(["Buy a new keyboard"]);
    expect(await mine(john)).toEqual([]);
    expect((await call(john, "GET", `/api/projects/${personalKey}/tasks`)).statusCode).toBe(404);
    const projects = (await call(jane, "GET", "/api/projects")).json<{ key: string }[]>();
    expect(projects.map((item) => item.key)).toEqual(["DEV", "WEB"]);
  });

  it("brings along the subtasks of a task assigned to you", async () => {
    await addTask("DEV", "Ship the board", { assigneeIds: [john.id] });
    const [parent] = await mine(john);
    await call(jane, "POST", "/api/projects/DEV/tasks", {
      title: "Draw the columns",
      parentId: parent?.id,
    });

    expect((await mine(john)).map((task) => task.title)).toEqual([
      "Ship the board",
      "Draw the columns",
    ]);
  });

  it("puts a task from another project in one of your own sections", async () => {
    await addTask("DEV", "Ship the board", { assigneeIds: [jane.id] });
    const { personalKey, tasks } = (await call(jane, "GET", "/api/my-tasks")).json<MyTasks>();
    const [assigned] = tasks;
    const section = (
      await call(jane, "POST", `/api/projects/${personalKey}/sections`, { name: "This week" })
    ).json<{ id: string }>();
    const theirs = (
      await call(jane, "POST", "/api/projects/DEV/sections", { name: "Doing" })
    ).json<{ id: string }>();
    const url = `/api/my-tasks/places/${assigned?.id ?? ""}`;

    expect((await call(jane, "PUT", url, { sectionId: theirs.id, position: 1 })).statusCode).toBe(
      400,
    );
    expect((await call(jane, "PUT", url, { sectionId: section.id, position: 4 })).statusCode).toBe(
      204,
    );
    const [moved] = await mine(jane);
    expect(moved).toMatchObject({ sectionId: section.id, position: 4 });
    const inProject = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    expect(inProject[0]?.sectionId).toBeNull();
  });

  it("keeps the order of subtasks that had a place of their own before", async () => {
    await addTask("DEV", "Ship the board", { assigneeIds: [jane.id] });
    await addTask("DEV", "Draw the columns", { assigneeIds: [jane.id] });
    const [parent, child] = await mine(jane);
    const place = { sectionId: null, position: -4 };
    await call(jane, "PUT", `/api/my-tasks/places/${child?.id ?? ""}`, place);
    await call(jane, "PATCH", `/api/projects/DEV/tasks/${String(child?.number)}`, {
      parentId: parent?.id,
      position: 7,
    });

    const nested = (await mine(jane)).find((task) => task.id === child?.id);
    expect(nested).toMatchObject({ parentId: parent?.id, position: 7 });
  });

  it("only places tasks you can see", async () => {
    const { personalKey } = (await call(jane, "GET", "/api/my-tasks")).json<MyTasks>();
    const created = (
      await call(jane, "POST", `/api/projects/${personalKey}/tasks`, { title: "Water the plants" })
    ).json<Task>();

    const url = `/api/my-tasks/places/${created.id}`;
    expect((await call(john, "PUT", url, { sectionId: null, position: 1 })).statusCode).toBe(404);
  });
});
