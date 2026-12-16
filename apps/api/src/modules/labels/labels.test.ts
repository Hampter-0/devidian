import type { Label, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "DELETE";

let server: Server;
let jane: TestUser;
let john: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function labels() {
  return (await call(jane, "GET", "/api/projects/DEV/labels")).json<Label[]>();
}

async function labelId(name: string) {
  const found = (await labels()).find((item) => item.name === name);
  if (!found) {
    throw new Error(`No label ${name}`);
  }
  return found.id;
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  john = await addUser(server, "John Doe", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Write the setup guide" });
});

afterEach(async () => {
  await server.app.close();
});

describe("labels", () => {
  it("gives a new project the default labels", async () => {
    expect((await labels()).map((item) => item.name)).toEqual([
      "chore",
      "docs",
      "feature",
      "fix",
      "refactor",
      "test",
    ]);
  });

  it("adds, renames and removes a label, refusing a second one with the same name", async () => {
    const created = await call(jane, "POST", "/api/projects/DEV/labels", {
      name: "design",
      color: "#EC4899",
    });
    expect(created.statusCode).toBe(201);
    expect(created.json<Label>()).toMatchObject({ name: "design", color: "#ec4899" });
    const { id } = created.json<Label>();

    const duplicate = { name: "fix", color: "#ec4899" };
    expect((await call(jane, "POST", "/api/projects/DEV/labels", duplicate)).statusCode).toBe(409);
    const renamed = await call(jane, "PATCH", `/api/projects/DEV/labels/${id}`, { name: "ui" });
    expect(renamed.json<Label>().name).toBe("ui");
    expect((await call(jane, "DELETE", `/api/projects/DEV/labels/${id}`)).statusCode).toBe(204);
    expect((await labels()).some((item) => item.id === id)).toBe(false);
  });

  it("puts labels on a task and takes them off when a label is removed", async () => {
    const fix = await labelId("fix");
    const docs = await labelId("docs");
    const tagged = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", {
      labelIds: [fix, docs],
    });
    expect(tagged.json<Task>().labels.map((item) => item.name)).toEqual(["docs", "fix"]);

    await call(jane, "DELETE", `/api/projects/DEV/labels/${fix}`);
    const [task] = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    expect(task?.labels.map((item) => item.name)).toEqual(["docs"]);
  });

  it("refuses a label from another project and hides labels from people outside it", async () => {
    await call(john, "POST", "/api/projects", { name: "Website", key: "WEB", color: "#3b82f6" });
    const other = (await call(john, "GET", "/api/projects/WEB/labels")).json<Label[]>()[0];
    const response = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", {
      labelIds: [other?.id],
    });
    expect(response.statusCode).toBe(400);
    expect((await call(john, "GET", "/api/projects/DEV/labels")).statusCode).toBe(404);
  });
});
