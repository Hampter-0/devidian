import type { Section, Task } from "@devidian/shared";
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

async function addSection(name: string, key = "DEV") {
  return (await call(jane, "POST", `/api/projects/${key}/sections`, { name })).json<Section>();
}

async function sectionNames() {
  const response = await call(jane, "GET", "/api/projects/DEV/sections");
  return response.json<Section[]>().map((section) => section.name);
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

describe("sections", () => {
  it("adds, renames and reorders sections", async () => {
    const todo = await addSection("To do");
    const doing = await addSection("Doing");

    await call(jane, "PATCH", `/api/projects/DEV/sections/${doing.id}`, {
      name: "In progress",
      position: todo.position - 1,
    });

    expect(await sectionNames()).toEqual(["In progress", "To do"]);
    expect((await call(jane, "POST", "/api/projects/DEV/sections", { name: " " })).statusCode).toBe(
      400,
    );
  });

  it("adds a section between two others", async () => {
    const todo = await addSection("To do");
    const done = await addSection("Done");
    const position = (todo.position + done.position) / 2;

    await call(jane, "POST", "/api/projects/DEV/sections", { name: "Doing", position });

    expect(await sectionNames()).toEqual(["To do", "Doing", "Done"]);
  });

  it("puts tasks in a section, moves them and keeps them when the section goes", async () => {
    const todo = await addSection("To do");
    const created = await call(jane, "POST", "/api/projects/DEV/tasks", {
      title: "Write the setup guide",
      sectionId: todo.id,
    });
    const moved = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", {
      sectionId: null,
      position: 0.5,
    });
    await call(jane, "PATCH", "/api/projects/DEV/tasks/1", { sectionId: todo.id });
    await call(jane, "DELETE", `/api/projects/DEV/sections/${todo.id}`);
    const [kept] = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();

    expect(created.json<Task>().sectionId).toBe(todo.id);
    expect(moved.json<Task>()).toMatchObject({ sectionId: null, position: 0.5 });
    expect(kept).toMatchObject({ title: "Write the setup guide", sectionId: null });
    expect(await sectionNames()).toEqual([]);
  });

  it("refuses a section from another project", async () => {
    const other = await addSection("Elsewhere", "WEB");

    const created = await call(jane, "POST", "/api/projects/DEV/tasks", {
      title: "Sneaky",
      sectionId: other.id,
    });
    await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Honest" });
    const moved = await call(jane, "PATCH", "/api/projects/DEV/tasks/1", { sectionId: other.id });

    expect(created.statusCode).toBe(400);
    expect(moved.statusCode).toBe(400);
    expect(
      (await call(jane, "PATCH", `/api/projects/DEV/sections/${other.id}`, { name: "Mine" }))
        .statusCode,
    ).toBe(404);
  });

  it("hides sections of projects you can't see", async () => {
    const todo = await addSection("To do");

    expect((await call(hampter, "GET", "/api/projects/DEV/sections")).statusCode).toBe(404);
    expect(
      (await call(hampter, "DELETE", `/api/projects/DEV/sections/${todo.id}`)).statusCode,
    ).toBe(404);
    expect(await sectionNames()).toEqual(["To do"]);
  });
});
