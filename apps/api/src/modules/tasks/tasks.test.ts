import type { Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "DELETE";

let server: Server;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addTask(title: string, actor = jane) {
  return (await call(actor, "POST", "/api/projects/DEV/tasks", { title })).json<Task>();
}

async function titles(filter = "incomplete", actor = jane) {
  const response = await call(actor, "GET", `/api/projects/DEV/tasks?filter=${filter}`);
  return response.json<Task[]>().map((task) => task.title);
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
});

afterEach(async () => {
  await server.app.close();
});

describe("tasks", () => {
  it("numbers tasks per project and never reuses a number", async () => {
    const first = await addTask("Write the setup guide");
    await call(jane, "DELETE", `/api/projects/DEV/tasks/${String(first.number)}`);
    const second = await addTask("Add a logo");

    expect(first).toMatchObject({ number: 1, completed: false, description: "" });
    expect(second.number).toBe(2);
    expect(await titles()).toEqual(["Add a logo"]);
  });

  it("adds a task on a day", async () => {
    const url = "/api/projects/DEV/tasks";
    const added = await call(jane, "POST", url, { title: "Party", dueDate: "2026-12-24" });
    expect(added.json<Task>()).toMatchObject({ dueDate: "2026-12-24", startDate: null });
    const wrong = await call(jane, "POST", url, { title: "Party", dueDate: "Friday" });
    expect(wrong.statusCode).toBe(400);
  });

  it("keeps the order tasks were added in", async () => {
    await addTask("First");
    await addTask("Second");
    await addTask("Third");

    expect(await titles()).toEqual(["First", "Second", "Third"]);
  });

  it("marks tasks complete and filters them", async () => {
    await addTask("Done soon");
    await addTask("Still open");

    const completed = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", { completed: true });

    expect(completed.json<Task>().completed).toBe(true);
    expect(await titles("incomplete")).toEqual(["Still open"]);
    expect(await titles("completed")).toEqual(["Done soon"]);
    expect(await titles("all")).toEqual(["Done soon", "Still open"]);
    const unfiltered = await call(jane, "GET", "/api/projects/DEV/tasks");
    expect(unfiltered.json<Task[]>()).toHaveLength(2);

    await call(jane, "PATCH", "/api/projects/DEV/tasks/1", { completed: false });
    expect(await titles("completed")).toEqual([]);
  });

  it("renames a task and rejects an empty title", async () => {
    await addTask("Typo in nmae");

    const renamed = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", {
      title: " Fix the name ",
    });
    const empty = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", { title: "   " });

    expect(renamed.json<Task>().title).toBe("Fix the name");
    expect(empty.statusCode).toBe(400);
  });

  it("hides tasks of projects you can't see", async () => {
    await addTask("Secret plan");

    expect((await call(hampter, "GET", "/api/projects/DEV/tasks")).statusCode).toBe(404);
    expect(
      (await call(hampter, "POST", "/api/projects/DEV/tasks", { title: "Sneaky" })).statusCode,
    ).toBe(404);
    expect(
      (await call(hampter, "PATCH", "/api/projects/DEV/tasks/1", { completed: true })).statusCode,
    ).toBe(404);
    expect((await call(hampter, "DELETE", "/api/projects/DEV/tasks/1")).statusCode).toBe(404);
    expect(await titles()).toEqual(["Secret plan"]);
  });

  it("answers 404 for a task that doesn't exist", async () => {
    expect(
      (await call(jane, "PATCH", "/api/projects/DEV/tasks/99", { title: "Ghost" })).statusCode,
    ).toBe(404);
    expect((await call(jane, "DELETE", "/api/projects/DEV/tasks/abc")).statusCode).toBe(404);
  });
});
