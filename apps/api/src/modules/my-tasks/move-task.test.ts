import type { MyTasks, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let jane: TestUser;
let john: TestUser;

function call(
  actor: TestUser,
  method: "GET" | "POST" | "PATCH" | "PUT",
  url: string,
  payload?: object,
) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function mine(actor: TestUser) {
  return (await call(actor, "GET", "/api/my-tasks")).json<MyTasks>();
}

function move(actor: TestUser, taskId: string, projectKey: string) {
  return call(actor, "PUT", `/api/my-tasks/projects/${taskId}`, { projectKey });
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  john = await addUser(server, "John Doe", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id] });
});

afterEach(async () => {
  await server.app.close();
});

describe("moving a task to a project", () => {
  it("moves a task of your own with its subtasks and keeps it in your My tasks", async () => {
    const { personalKey } = await mine(jane);
    const section = (
      await call(jane, "POST", `/api/projects/${personalKey}/sections`, { name: "Soon" })
    ).json<{ id: string }>();
    const created = (
      await call(jane, "POST", `/api/projects/${personalKey}/tasks`, { title: "Water the plants" })
    ).json<Task>();
    await call(jane, "PATCH", `/api/projects/${personalKey}/tasks/${String(created.number)}`, {
      sectionId: section.id,
    });
    await call(jane, "POST", `/api/projects/${personalKey}/tasks`, {
      title: "Buy a can",
      parentId: created.id,
    });

    expect((await move(jane, created.id, "DEV")).statusCode).toBe(204);

    const tasks = (await mine(jane)).tasks;
    const moved = tasks.find((task) => task.id === created.id);
    expect(moved).toMatchObject({ projectKey: "DEV", number: 1, sectionId: section.id });
    expect(moved?.assignees.map((person) => person.id)).toEqual([jane.id]);
    const project = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    expect(project.map((task) => [task.title, task.sectionId])).toEqual([
      ["Water the plants", null],
      ["Buy a can", null],
    ]);

    expect((await move(jane, created.id, personalKey)).statusCode).toBe(204);
    const back = (await mine(jane)).tasks.find((task) => task.id === created.id);
    expect(back).toMatchObject({ projectKey: personalKey, sectionId: section.id });
  });

  it("drops assignees who can't see the new project and refuses what you can't see", async () => {
    await call(jane, "POST", "/api/projects", { name: "Website", key: "WEB", color: "#7c5cff" });
    await call(jane, "PUT", "/api/projects/WEB/access", { memberIds: [jane.id, john.id] });
    const created = (
      await call(jane, "POST", "/api/projects/WEB/tasks", { title: "Add a logo" })
    ).json<Task>();
    await call(jane, "PATCH", `/api/projects/WEB/tasks/${String(created.number)}`, {
      assigneeIds: [jane.id, john.id],
    });

    expect((await move(john, created.id, "DEV")).statusCode).toBe(404);
    await move(jane, created.id, "DEV");

    const [moved] = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    expect(moved?.assignees.map((person) => person.id)).toEqual([jane.id]);
    expect((await mine(john)).tasks).toEqual([]);
  });

  it("refuses to move a subtask on its own", async () => {
    const { personalKey } = await mine(jane);
    const parent = (
      await call(jane, "POST", `/api/projects/${personalKey}/tasks`, { title: "Plan the trip" })
    ).json<Task>();
    const subtask = (
      await call(jane, "POST", `/api/projects/${personalKey}/tasks`, {
        title: "Book a train",
        parentId: parent.id,
      })
    ).json<Task>();
    expect((await move(jane, subtask.id, "DEV")).statusCode).toBe(400);
  });
});
