import type { MyTasks, Task, TaskPage } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

let server: Server;
let jane: TestUser;
let john: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function mine(actor: TestUser) {
  return (await call(actor, "GET", "/api/my-tasks")).json<MyTasks>();
}

async function add(actor: TestUser, key: string, input: object) {
  return (await call(actor, "POST", `/api/projects/${key}/tasks`, input)).json<Task>();
}

async function listed(actor: TestUser, key: string) {
  return (await call(actor, "GET", `/api/projects/${key}/tasks`)).json<Task[]>();
}

function change(actor: TestUser, task: Task, input: object) {
  const url = `/api/projects/${task.projectKey}/tasks/${String(task.number)}`;
  return call(actor, "PATCH", url, input);
}

async function status(actor: TestUser, method: Method, url: string, payload?: object) {
  return (await call(actor, method, url, payload)).statusCode;
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  john = await addUser(server, "John Doe", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "POST", "/api/projects", { name: "Website", key: "WEB", color: "#22aa55" });
  await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id] });
  await call(jane, "PUT", "/api/projects/WEB/access", { memberIds: [jane.id, john.id] });
});

afterEach(async () => {
  await server.app.close();
});

describe("projects of a task", () => {
  it("gives a task its old number back when it returns", async () => {
    const { personalKey } = await mine(jane);
    const task = await add(jane, personalKey, { title: "Water the plants" });
    await add(jane, personalKey, { title: "Buy a can", parentId: task.id });
    const url = `/api/tasks/${task.id}/projects/DEV`;

    expect(await status(jane, "PUT", url)).toBe(204);
    const [inProject] = await listed(jane, "DEV");
    expect(inProject).toMatchObject({ projectKey: "DEV", number: 1 });
    expect(inProject?.assignees.map((person) => person.id)).toEqual([jane.id]);

    expect(await status(jane, "DELETE", url)).toBe(204);
    const back = (await mine(jane)).tasks;
    expect(back.map((item) => [item.title, item.projectKey, item.number])).toEqual([
      ["Water the plants", personalKey, 1],
      ["Buy a can", personalKey, 2],
    ]);
    expect(back[0]?.projects).toEqual([]);

    await add(jane, "DEV", { title: "Something else" });
    await call(jane, "PUT", url);
    expect((await listed(jane, "DEV")).map((item) => item.number).sort()).toEqual([1, 2, 3]);
  });

  it("shows a task in several projects, each with its own section", async () => {
    const section = (
      await call(jane, "POST", "/api/projects/WEB/sections", { name: "Doing" })
    ).json<{ id: string }>();
    const task = await add(jane, "DEV", { title: "Add a logo" });
    await add(jane, "DEV", { title: "Draw it", parentId: task.id });
    const url = `/api/tasks/${task.id}/projects/WEB`;

    expect(await status(jane, "PUT", url, { sectionId: section.id })).toBe(204);
    const [shared, subtask] = await listed(jane, "WEB");
    expect(shared).toMatchObject({ projectKey: "DEV", number: 1, sectionId: section.id });
    expect(subtask?.title).toBe("Draw it");
    expect(shared?.projects.map((project) => project.key)).toEqual(["DEV", "WEB"]);
    expect((await listed(jane, "DEV"))[0]?.sectionId).toBeNull();

    const [forJohn] = await listed(john, "WEB");
    expect(forJohn?.projects.map((project) => project.key)).toEqual(["WEB"]);
    expect((await change(john, task, { title: "Add the logo" })).statusCode).toBe(200);

    expect(await status(jane, "DELETE", `/api/tasks/${task.id}/projects/DEV`)).toBe(204);
    const [left] = await listed(jane, "WEB");
    expect(left).toMatchObject({ projectKey: "WEB", sectionId: section.id });
    expect(await listed(jane, "DEV")).toEqual([]);
  });

  it("keeps the labels by name", async () => {
    const task = await add(jane, "DEV", { title: "Add a logo" });
    const label = (
      await call(jane, "POST", "/api/projects/DEV/labels", { name: "artwork", color: "#7c5cff" })
    ).json<{ id: string }>();
    await change(jane, task, { labelIds: [label.id] });
    await call(jane, "PUT", `/api/tasks/${task.id}/projects/WEB`);
    await call(jane, "DELETE", `/api/tasks/${task.id}/projects/DEV`);
    expect((await listed(jane, "WEB"))[0]?.labels.map((item) => item.name)).toEqual(["artwork"]);
  });

  it("refuses subtasks and projects or tasks you can't see", async () => {
    const task = await add(jane, "DEV", { title: "Plan the trip" });
    const subtask = await add(jane, "DEV", { title: "Book a train", parentId: task.id });
    expect(await status(jane, "PUT", `/api/tasks/${subtask.id}/projects/WEB`)).toBe(400);
    expect(await status(john, "PUT", `/api/tasks/${task.id}/projects/WEB`)).toBe(404);
    expect(await status(jane, "PUT", `/api/tasks/${task.id}/projects/NOPE`)).toBe(404);
    const { personalKey } = await mine(jane);
    expect(await status(jane, "PUT", `/api/tasks/${task.id}/projects/${personalKey}`)).toBe(404);
  });
});

describe("who can open a task", () => {
  it("lets everyone open a public task and closes it again", async () => {
    const { personalKey } = await mine(jane);
    const task = await add(jane, personalKey, { title: "Buy a cake" });
    const url = `/api/projects/${personalKey}/tasks/${String(task.number)}`;
    expect(await status(john, "GET", url)).toBe(404);

    await change(jane, task, { isPublic: true });
    expect((await call(john, "GET", url)).json<TaskPage>().task.title).toBe("Buy a cake");
    expect((await mine(john)).tasks).toEqual([]);

    await change(jane, task, { isPublic: false });
    expect(await status(john, "GET", url)).toBe(404);
  });

  it("opens a task without a project for its assignee and collaborators", async () => {
    const { personalKey } = await mine(jane);
    const task = await add(jane, personalKey, { title: "Order lunch" });
    const url = `/api/projects/${personalKey}/tasks/${String(task.number)}`;
    const followUrl = `/api/tasks/${task.id}/collaborators/${john.id}`;

    expect(await status(john, "PUT", followUrl)).toBe(404);
    expect(await status(jane, "PUT", followUrl)).toBe(204);
    expect(await status(john, "GET", url)).toBe(200);
    await call(jane, "DELETE", followUrl);
    expect(await status(john, "GET", url)).toBe(404);

    await change(jane, task, { assigneeIds: [john.id] });
    expect((await mine(john)).tasks.map((item) => item.title)).toEqual(["Order lunch"]);
  });
});
