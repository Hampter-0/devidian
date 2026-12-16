import type { Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "DELETE";

let server: Server;
let jane: TestUser;
let parent: Task;

function call(method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: jane.cookie }, payload });
}

async function list(filter = "all") {
  return (await call("GET", `/api/projects/DEV/tasks?filter=${filter}`)).json<Task[]>();
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  await call("POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  parent = (
    await call("POST", "/api/projects/DEV/tasks", { title: "Ship the board" })
  ).json<Task>();
});

afterEach(async () => {
  await server.app.close();
});

describe("subtasks", () => {
  it("adds a subtask with its own number under a task", async () => {
    const response = await call("POST", "/api/projects/DEV/tasks", {
      title: "Draw the columns",
      parentId: parent.id,
    });
    expect(response.statusCode).toBe(201);
    expect(response.json<Task>()).toMatchObject({
      number: 2,
      parentId: parent.id,
      sectionId: null,
    });
  });

  it("refuses a subtask of a subtask", async () => {
    const child = (
      await call("POST", "/api/projects/DEV/tasks", {
        title: "Draw the columns",
        parentId: parent.id,
      })
    ).json<Task>();
    const response = await call("POST", "/api/projects/DEV/tasks", {
      title: "Pick colours",
      parentId: child.id,
    });
    expect(response.statusCode).toBe(400);
  });

  it("keeps completed subtasks in the incomplete list and removes them with their parent", async () => {
    await call("POST", "/api/projects/DEV/tasks", {
      title: "Draw the columns",
      parentId: parent.id,
    });
    await call("PATCH", "/api/projects/DEV/tasks/2", { completed: true });
    expect((await list("incomplete")).map((task) => task.number)).toEqual([1, 2]);

    await call("DELETE", "/api/projects/DEV/tasks/1");
    expect(await list()).toEqual([]);
  });

  it("makes a task a subtask of another and back", async () => {
    await call("POST", "/api/projects/DEV/tasks", { title: "Draw the columns" });
    const nested = await call("PATCH", "/api/projects/DEV/tasks/2", { parentId: parent.id });
    expect(nested.json<Task>()).toMatchObject({ parentId: parent.id, sectionId: null });

    const back = await call("PATCH", "/api/projects/DEV/tasks/2", { parentId: null });
    expect(back.json<Task>().parentId).toBeNull();
  });

  it("refuses to nest a task under itself, under a subtask or when it has subtasks", async () => {
    const child = (
      await call("POST", "/api/projects/DEV/tasks", {
        title: "Draw the columns",
        parentId: parent.id,
      })
    ).json<Task>();
    const other = (
      await call("POST", "/api/projects/DEV/tasks", { title: "Add a logo" })
    ).json<Task>();

    expect(
      (await call("PATCH", "/api/projects/DEV/tasks/1", { parentId: parent.id })).statusCode,
    ).toBe(400);
    expect(
      (await call("PATCH", "/api/projects/DEV/tasks/3", { parentId: child.id })).statusCode,
    ).toBe(400);
    expect(
      (await call("PATCH", "/api/projects/DEV/tasks/1", { parentId: other.id })).statusCode,
    ).toBe(400);
  });
});
