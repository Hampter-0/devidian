import type { Story, Task, TaskLink } from "@devidian/shared";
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

async function add(title: string, extra: object = {}) {
  return (await call(jane, "POST", "/api/projects/DEV/tasks", { title, ...extra })).json<Task>();
}

async function reload(task: Task) {
  const list = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
  return list.find((item) => item.id === task.id);
}

async function stories(task: Task) {
  return (await call(jane, "GET", `/api/tasks/${task.id}/stories`)).json<Story[]>();
}

function change(task: Task, input: object) {
  return call(jane, "PATCH", `/api/projects/DEV/tasks/${String(task.number)}`, input);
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

describe("around a task", () => {
  it("likes a task and takes it back", async () => {
    const task = await add("Ship the board");
    await call(jane, "PUT", `/api/tasks/${task.id}/like`);
    expect((await reload(task))?.likes).toEqual([jane.id]);
    await call(jane, "DELETE", `/api/tasks/${task.id}/like`);
    expect((await reload(task))?.likes).toEqual([]);
    expect((await call(john, "PUT", `/api/tasks/${task.id}/like`)).statusCode).toBe(404);
  });

  it("links tasks that wait for each other", async () => {
    const design = await add("Design");
    const build = await add("Build");
    const url = `/api/tasks/${build.id}/dependencies`;
    await call(jane, "POST", url, { otherId: design.id, kind: "blockedBy" });
    expect((await reload(build))?.blockedBy.map((link) => link.title)).toEqual(["Design"]);
    expect((await reload(design))?.blocking.map((link) => link.title)).toEqual(["Build"]);

    await call(jane, "POST", url, { otherId: design.id, kind: "blocking" });
    expect((await reload(build))?.blockedBy).toEqual([]);
    expect((await reload(build))?.blocking).toHaveLength(1);
    await call(jane, "POST", `${url}/remove`, { otherId: design.id, kind: "blocking" });
    expect((await reload(build))?.blocking).toEqual([]);

    const itself = { otherId: build.id, kind: "blocking" };
    expect((await call(jane, "POST", url, itself)).statusCode).toBe(404);
  });

  it("finds tasks by name, only the ones you can open", async () => {
    const task = await add("Pick a 100% font");
    await add("Pick a colour");
    const url = `/api/tasks/search?q=${encodeURIComponent("100%")}`;
    const found = (await call(jane, "GET", url)).json<TaskLink[]>();
    expect(found.map((link) => link.id)).toEqual([task.id]);
    expect((await call(john, "GET", url)).json()).toEqual([]);
  });

  it("keeps comments next to what changed", async () => {
    const task = await add("Ship the board");
    await call(jane, "POST", `/api/tasks/${task.id}/comments`, { text: "Almost there" });
    await change(task, { completed: true, dueDate: "2027-02-01" });
    const list = await stories(task);
    expect(list.map((story) => [story.kind, story.text])).toEqual([
      ["comment", "Almost there"],
      ["completed", ""],
      ["due", "2027-02-01"],
    ]);

    const [comment, completed] = list;
    const url = `/api/comments/${comment?.id ?? ""}`;
    await call(jane, "PATCH", url, { text: "Done!" });
    expect((await stories(task))[0]).toMatchObject({ text: "Done!" });
    expect((await call(john, "DELETE", url)).statusCode).toBe(404);
    const event = `/api/comments/${completed?.id ?? ""}`;
    expect((await call(jane, "DELETE", event)).statusCode).toBe(404);
    expect((await call(jane, "DELETE", url)).statusCode).toBe(204);
    expect(await stories(task)).toHaveLength(2);
  });

  it("lets the owner delete a comment on a task they can see, but not change it", async () => {
    const jill = await addUser(server, "Jill Doe", "owner");
    const task = await add("Ship the board");
    await call(jane, "POST", `/api/tasks/${task.id}/comments`, { text: "Buy seeds here" });
    const comment = `/api/comments/${(await stories(task))[0]?.id ?? ""}`;
    expect((await call(jill, "DELETE", comment)).statusCode).toBe(404);

    await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [jane.id, jill.id] });
    expect((await call(jill, "PATCH", comment, { text: "Mine" })).statusCode).toBe(404);
    expect((await call(jill, "DELETE", comment)).statusCode).toBe(204);
    expect(await stories(task)).toEqual([]);
  });

  it("counts comments and keeps replies in the thread they are in", async () => {
    const task = await add("Ship the board");
    const url = `/api/tasks/${task.id}/comments`;
    await call(jane, "POST", url, { text: "Which colour?" });
    const [first] = await stories(task);
    await call(jane, "POST", url, { text: "Purple", parentId: first?.id });
    const reply = (await stories(task))[1];
    await call(jane, "POST", url, { text: "Nice", parentId: reply?.id });

    expect((await stories(task)).map((story) => story.parentId)).toEqual([
      null,
      first?.id,
      first?.id,
    ]);
    expect((await reload(task))?.commentCount).toBe(3);
    const elsewhere = await add("Something else");
    const wrong = { text: "Lost", parentId: first?.id };
    const answer = await call(jane, "POST", `/api/tasks/${elsewhere.id}/comments`, wrong);
    expect(answer.statusCode).toBe(404);

    await call(jane, "DELETE", `/api/comments/${first?.id ?? ""}`);
    expect((await reload(task))?.commentCount).toBe(0);
  });

  it("lets the people a comment names follow the task", async () => {
    const task = await add("Ship the board");
    const body = { text: "Can you look, @John Doe?", mentionIds: [john.id] };
    await call(jane, "POST", `/api/tasks/${task.id}/comments`, body);
    const names = (await reload(task))?.collaborators.map((person) => person.name);
    expect(names).toEqual(["Jane Doe", "John Doe"]);
    expect((await call(john, "GET", `/api/tasks/${task.id}/stories`)).statusCode).toBe(200);
  });

  it("answers comments with an emoji and pins them", async () => {
    const task = await add("Ship the board");
    await call(jane, "POST", `/api/tasks/${task.id}/comments`, { text: "Done!" });
    const [comment] = await stories(task);
    const url = `/api/comments/${comment?.id ?? ""}`;
    await call(jane, "PUT", `${url}/reactions`, { emoji: "👍", on: true });
    await call(jane, "PUT", `${url}/pin`, { pinned: true });
    expect((await stories(task))[0]).toMatchObject({
      pinned: true,
      reactions: [{ emoji: "👍", userIds: [jane.id] }],
    });

    await call(jane, "PUT", `${url}/reactions`, { emoji: "👍", on: false });
    expect((await stories(task))[0]?.reactions).toEqual([]);
    const text = await call(jane, "PUT", `${url}/reactions`, { emoji: "hi", on: true });
    expect(text.statusCode).toBe(400);
    const hidden = await call(john, "PUT", `${url}/reactions`, { emoji: "👍", on: true });
    expect(hidden.statusCode).toBe(404);
  });

  it("copies only what you pick", async () => {
    const task = await add("Ship the board");
    await add("Draw the columns", { parentId: task.id });
    await change(task, {
      description: "All of it",
      dueDate: "2027-02-01",
      startDate: "2027-01-20",
      assigneeIds: [jane.id],
    });
    const made = await call(jane, "POST", `/api/tasks/${task.id}/duplicate`, {
      title: "Ship the list",
      include: ["description", "subtasks"],
    });
    expect(made.statusCode).toBe(201);
    const copy = made.json<Task>();
    expect(copy).toMatchObject({ title: "Ship the list", description: "All of it", number: 3 });
    expect(copy).toMatchObject({ assignees: [], dueDate: null, startDate: null });
    const list = (await call(jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    expect(list.filter((item) => item.parentId === copy.id)).toHaveLength(1);
  });

  it("merges a duplicate into the task to keep", async () => {
    const [first, second, other] = [await add("Login"), await add("Log in"), await add("Test")];
    await call(jane, "PUT", `/api/tasks/${second.id}/like`);
    await call(jane, "PUT", `/api/tasks/${second.id}/collaborators/${john.id}`);
    await call(jane, "POST", `/api/tasks/${second.id}/dependencies`, {
      otherId: other.id,
      kind: "blocking",
    });
    const url = `/api/tasks/${second.id}/merge`;
    expect((await call(jane, "POST", url, { intoId: first.id })).statusCode).toBe(204);

    const kept = await reload(first);
    expect(kept?.likes).toEqual([jane.id]);
    expect(kept?.collaborators.map((person) => person.id)).toEqual([jane.id, john.id]);
    expect(kept?.blocking.map((link) => link.title)).toEqual(["Test"]);
    expect((await reload(second))?.completed).toBe(true);
    expect((await stories(second)).at(-1)).toMatchObject({ kind: "merged", text: "Login" });
  });
});
