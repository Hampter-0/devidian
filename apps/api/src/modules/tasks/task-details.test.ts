import type { Person, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "PUT";

let server: Server;
let jane: TestUser;
let john: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

function change(changes: object) {
  return call(jane, "PATCH", "/api/projects/DEV/tasks/1", changes);
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  john = await addUser(server, "John Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id, john.id] });
  await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Write the setup guide" });
});

afterEach(async () => {
  await server.app.close();
});

describe("task details", () => {
  it("lists the people who can see the project as assignees", async () => {
    const response = await call(jane, "GET", "/api/projects/DEV/assignees");

    expect(response.json<Person[]>().map((person) => person.name)).toEqual([
      "Jane Doe",
      "John Doe",
    ]);
    expect((await call(hampter, "GET", "/api/projects/DEV/assignees")).statusCode).toBe(404);
  });

  it("assigns several people, keeps their order and unassigns them", async () => {
    const both = await change({ assigneeIds: [john.id, jane.id, john.id] });
    const onlyJane = await change({ assigneeIds: [jane.id] });
    const listed = await call(jane, "GET", "/api/projects/DEV/tasks");
    const nobody = await change({ assigneeIds: [] });

    expect(both.json<Task>().assignees.map((person) => person.name)).toEqual([
      "John Doe",
      "Jane Doe",
    ]);
    expect(onlyJane.json<Task>().assignees).toEqual([
      { id: jane.id, name: "Jane Doe", image: null },
    ]);
    expect(listed.json<Task[]>()[0]?.assignees).toHaveLength(1);
    expect(nobody.json<Task>().assignees).toEqual([]);
  });

  it("refuses an assignee who can't see the project", async () => {
    const response = await change({ assigneeIds: [john.id, hampter.id] });

    expect(response.statusCode).toBe(400);
    expect(response.json<{ message: string }>().message).toBe("That person can't see this project");
    expect((await change({ title: "Still here" })).json<Task>().assignees).toEqual([]);
  });

  it("sets and clears the priority and estimate", async () => {
    const [created] = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    expect(created).toMatchObject({ priority: "none", estimate: null });

    const set = await change({ priority: "high", estimate: 5 });
    expect(set.json<Task>()).toMatchObject({ priority: "high", estimate: 5 });

    const cleared = await change({ priority: "none", estimate: null });
    expect(cleared.json<Task>()).toMatchObject({ priority: "none", estimate: null });
    expect((await change({ priority: "extreme" })).statusCode).toBe(400);
    expect((await change({ estimate: 1.5 })).statusCode).toBe(400);
  });

  it("sets, keeps and clears the due date and description", async () => {
    const due = await change({ dueDate: "2026-12-24", description: "Cover Docker and Caddy." });
    const renamed = await change({ title: "Write the deploy guide" });
    const cleared = await change({ dueDate: null });

    expect(due.json<Task>()).toMatchObject({
      dueDate: "2026-12-24",
      description: "Cover Docker and Caddy.",
    });
    expect(renamed.json<Task>().dueDate).toBe("2026-12-24");
    expect(cleared.json<Task>().dueDate).toBeNull();
    expect((await change({ dueDate: "24-12-2026" })).statusCode).toBe(400);
  });
});
