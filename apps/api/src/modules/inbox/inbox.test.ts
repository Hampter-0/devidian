import type { Field, InboxPage, Story, Task, Unread } from "@devidian/shared";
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

async function add(title: string) {
  return (await call(jane, "POST", "/api/projects/DEV/tasks", { title })).json<Task>();
}

function change(actor: TestUser, task: Task, input: object) {
  return call(actor, "PATCH", `/api/projects/DEV/tasks/${String(task.number)}`, input);
}

function comment(actor: TestUser, task: Task, text: string, mentionIds: string[] = []) {
  return call(actor, "POST", `/api/tasks/${task.id}/comments`, { text, mentionIds });
}

async function inbox(actor: TestUser, query = "") {
  return (await call(actor, "GET", `/api/inbox?${query}`)).json<InboxPage>().items;
}

async function kinds(actor: TestUser, query = "") {
  return (await inbox(actor, query)).map(({ kind }) => kind);
}

async function unread(actor: TestUser) {
  return (await call(actor, "GET", "/api/inbox/unread")).json<Unread>().count;
}

function access(memberIds: string[]) {
  return call(jane, "PUT", "/api/projects/DEV/access", { memberIds });
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  john = await addUser(server, "John Doe", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await access([jane.id, john.id]);
});

afterEach(async () => {
  await server.app.close();
});

describe("what ends up in the inbox", () => {
  it("tells you about a task you get, but not about what you do yourself", async () => {
    const task = await add("Feed the hampter");
    await change(jane, task, { assigneeIds: [jane.id, john.id] });
    const [item] = await inbox(john);
    expect(item).toMatchObject({ kind: "assigned", actor: { name: "Jane Doe" }, read: false });
    expect(item?.task).toMatchObject({ title: "Feed the hampter", projectKey: "DEV" });
    expect(await inbox(jane)).toEqual([]);
  });

  it("follows a task for who made it, has it or commented on it", async () => {
    const task = await add("Feed the hampter");
    await comment(john, task, "On it");
    expect(await inbox(jane)).toMatchObject([{ kind: "commented", text: "On it" }]);
    await comment(jane, task, "Thanks");
    expect(await inbox(john)).toMatchObject([{ kind: "commented", text: "Thanks" }]);

    await call(john, "DELETE", `/api/tasks/${task.id}/collaborators/${john.id}`);
    await comment(jane, task, "Anyone?");
    expect(await inbox(john)).toHaveLength(1);
  });

  it("gives one notification for a comment that names you", async () => {
    const task = await add("Feed the hampter");
    await comment(john, task, "Hi");
    await comment(jane, task, "@John Doe look", [john.id]);
    expect(await kinds(john)).toEqual(["mentioned"]);
    expect(await kinds(john, "view=mentions")).toEqual(["mentioned"]);
  });

  it("notices who a description or an edited comment names", async () => {
    const task = await add("Feed the hampter");
    await change(jane, task, { description: "Ask @John Doe" });
    await change(jane, task, { description: "Please ask @John Doe" });
    expect(await kinds(john)).toEqual(["mentioned"]);

    const other = await add("Clean the cage");
    await comment(jane, other, "Hello");
    const url = `/api/tasks/${other.id}/stories`;
    const [story] = (await call(jane, "GET", url)).json<Story[]>();
    await call(jane, "PATCH", `/api/comments/${story?.id ?? ""}`, { text: "Hello @John Doe" });
    expect((await inbox(john))[0]).toMatchObject({ kind: "mentioned", text: "Hello @John Doe" });
  });

  it("tells you when you are added, once", async () => {
    const task = await add("Feed the hampter");
    const url = `/api/tasks/${task.id}/collaborators/${john.id}`;
    await call(jane, "PUT", url);
    await call(jane, "PUT", url);
    expect(await kinds(john)).toEqual(["added"]);
  });

  it("keeps only the last of several new dates, and tells when it is done", async () => {
    const task = await add("Feed the hampter");
    await change(jane, task, { assigneeIds: [john.id] });
    await change(jane, task, { dueDate: "2026-12-24" });
    await change(jane, task, { dueDate: "2026-12-25" });
    await change(jane, task, { completed: true });
    const items = await inbox(john);
    expect(items.map(({ kind }) => kind)).toEqual(["completed", "due", "assigned"]);
    expect(items[1]?.text).toBe("2026-12-25");
  });

  it("tells you when nothing blocks your task anymore", async () => {
    const [design, copy, build] = [await add("Design"), await add("Copy"), await add("Build")];
    for (const other of [design, copy]) {
      const input = { otherId: other.id, kind: "blockedBy" };
      await call(jane, "POST", `/api/tasks/${build.id}/dependencies`, input);
    }
    await change(john, build, { assigneeIds: [john.id] });
    await change(jane, design, { completed: true });
    expect(await inbox(john)).toEqual([]);
    await change(jane, copy, { completed: true });
    expect(await inbox(john)).toMatchObject([{ kind: "unblocked", task: { title: "Build" } }]);
  });

  it("tells about a field that asks for it", async () => {
    const task = await add("Feed the hampter");
    const base = "/api/projects/DEV/fields";
    for (const [name, notify] of [
      ["Stage", true],
      ["Notes", false],
    ] as const) {
      const made = await call(jane, "POST", base, { name, type: "text", notify });
      const field = made.json<Field>();
      const url = `/api/projects/DEV/tasks/${String(task.number)}/fields/${field.id}`;
      const saved = await call(john, "PUT", url, { value: "Ready" });
      expect(saved.statusCode).toBeLessThan(300);
    }
    expect(await inbox(jane)).toMatchObject([{ kind: "field", text: "Stage" }]);
  });
});

describe("who can see it", () => {
  it("hides a task from who left its project, even if they followed it", async () => {
    const task = await add("Secret");
    await change(jane, task, { assigneeIds: [john.id] });
    expect(await unread(john)).toBe(1);
    await access([jane.id]);
    expect(await inbox(john)).toEqual([]);
    expect(await unread(john)).toBe(0);
    await comment(jane, task, "Still here?");
    await access([jane.id, john.id]);
    expect(await kinds(john)).toEqual(["assigned"]);
  });

  it("never changes someone else's", async () => {
    const task = await add("Feed the hampter");
    await change(jane, task, { assigneeIds: [john.id] });
    const [item] = await inbox(john);
    await call(jane, "PATCH", "/api/inbox", { ids: [item?.id], read: true });
    expect(await unread(john)).toBe(1);
    expect((await server.app.inject({ url: "/api/inbox" })).statusCode).toBe(401);
  });
});

describe("tidying up", () => {
  it("reads, bookmarks and archives", async () => {
    const task = await add("Feed the hampter");
    await change(jane, task, { assigneeIds: [john.id] });
    await comment(jane, task, "Look");
    const [first, second] = await inbox(john);
    const ids = [first?.id];
    await call(john, "PATCH", "/api/inbox", { ids, read: true, bookmarked: true });
    expect(await unread(john)).toBe(1);
    expect(await kinds(john, "unread=true")).toEqual(["assigned"]);
    expect(await kinds(john, "view=bookmarks")).toEqual(["commented"]);

    await call(john, "PATCH", "/api/inbox", { ids: [second?.id], archived: true });
    expect(await kinds(john)).toEqual(["commented"]);
    expect(await kinds(john, "view=archive")).toEqual(["assigned"]);

    const all = (await call(john, "POST", "/api/inbox/archive-all")).json<{ ids: string[] }>();
    expect(all.ids).toEqual(ids);
    expect(await inbox(john)).toEqual([]);
    await call(john, "PATCH", "/api/inbox", { ids: all.ids, archived: false });
    expect(await kinds(john)).toEqual(["commented"]);
  });

  it("filters, sorts and pages", async () => {
    const mine = await add("Mine");
    await change(jane, mine, { assigneeIds: [john.id] });
    const other = await add("Other");
    await comment(john, other, "Hi");
    await comment(jane, other, "Hello");
    expect(await kinds(john)).toEqual(["commented", "assigned"]);
    expect(await kinds(john, "sort=relevance")).toEqual(["assigned", "commented"]);
    expect(await kinds(john, "assignedToMe=true")).toEqual(["assigned"]);
    expect(await kinds(jane, "assignedByMe=true")).toEqual([]);
    await comment(john, mine, "Done soon");
    expect(await kinds(jane, "assignedByMe=true")).toEqual(["commented"]);
    expect(await kinds(john, `from=${john.id}`)).toEqual([]);
    const page = (await call(john, "GET", "/api/inbox?limit=1")).json<InboxPage>();
    expect(page).toMatchObject({ more: true, items: [{ kind: "commented" }] });
  });
});
