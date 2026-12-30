import type { Field, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { makeToken, mcpClient } from "../../testing/mcp-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
} from "../../testing/notifications-fixture.js";

let fixture: NotificationsFixture;
let jane: ReturnType<typeof mcpClient>;

const initialize = {
  protocolVersion: "2025-06-18",
  capabilities: {},
  clientInfo: { name: "hampter", version: "1" },
};

const add = (path: string, body: object) =>
  fixture.call(fixture.jane, "POST", `/api/projects/DEV/${path}`, body);

beforeEach(async () => {
  fixture = await notificationsFixture();
  jane = mcpClient(fixture, await makeToken(fixture, fixture.jane));
});

afterEach(async () => {
  await fixture.app.close();
});

describe("the MCP server", () => {
  it("tells who it is and what it can do", async () => {
    const hello = await jane.ask("initialize", initialize);
    expect(hello.result?.instructions).toContain("You work as Jane Doe");
    const { result } = await jane.ask("tools/list");
    expect(result?.tools?.map(({ name }) => name).sort()).toEqual([
      "add_sticky_notes",
      "comment_on_task",
      "create_note",
      "create_sticky_board",
      "create_task",
      "draw_diagram",
      "get_note",
      "get_project",
      "get_sticky_board",
      "get_task",
      "list_notes",
      "list_projects",
      "list_sticky_boards",
      "list_tasks",
      "list_vaults",
      "make_tasks_from_stickies",
      "my_tasks",
      "search",
      "set_task_field",
      "update_note",
      "update_sticky_note",
      "update_task",
    ]);
  });

  it("has no tools that change something for a token that only reads", async () => {
    const reader = mcpClient(fixture, await makeToken(fixture, fixture.jane, "read"));
    const { result } = await reader.ask("tools/list");
    expect(result?.tools).toHaveLength(11);
    expect(result?.tools?.every(({ annotations }) => "readOnlyHint" in annotations)).toBe(true);
    const refused = await reader.ask("tools/call", {
      name: "create_task",
      arguments: { project: "DEV", title: "Feed it" },
    });
    expect(refused.error ?? refused.result?.isError).toBeTruthy();
    expect(await reader.use("list_tasks", { project: "DEV" })).toEqual({ total: 0, tasks: [] });
  });

  it("needs a token, also from someone who is signed in, and refuses other sites", async () => {
    const payload = { jsonrpc: "2.0", id: 1, method: "tools/list" };
    const headers = { cookie: fixture.jane.cookie };
    const url = "/api/mcp";
    const signedIn = await fixture.app.inject({ method: "POST", url, headers, payload });
    expect(signedIn.statusCode).toBe(401);
    expect(signedIn.headers["www-authenticate"]).toBe("Bearer");
    const elsewhere = await jane.send("tools/list", {}, { origin: "https://evil.example.com" });
    expect(elsewhere.statusCode).toBe(403);
    expect((await jane.send("tools/list")).statusCode).toBe(200);
  });
});

describe("tasks", () => {
  it("are made with names instead of ids, and everyone hears about it", async () => {
    await add("sections", { name: "Doing" });
    await add("labels", { name: "Bug", color: "#ff0000" });
    const made = await jane.use("create_task", {
      project: "dev",
      title: "Feed the hampter",
      description: "With **seeds**",
      assignees: ["John"],
      labels: ["bug"],
      section: "doing",
      priority: "high",
      dueDate: "2027-01-31",
    });
    expect(made).toEqual({
      task: "DEV-1",
      title: "Feed the hampter",
      url: "http://localhost:3000/tasks/DEV-1",
      state: "open",
      projects: ["DEV"],
      section: "Doing",
      assignees: ["John Doe"],
      labels: ["Bug"],
      priority: "high",
      dueDate: "2027-01-31",
    });
    expect(await fixture.inbox(fixture.john)).toHaveLength(1);
  });

  it("aren't half made when a name is wrong", async () => {
    const wrong = { project: "DEV", title: "Feed it", assignees: ["Jack Doe"] };
    expect(await jane.problem("create_task", wrong)).toBe(
      'No person called "Jack Doe". There is: "Jane Doe", "John Doe".',
    );
    const list = await fixture.call(fixture.jane, "GET", "/api/projects/DEV/tasks");
    expect(list.json<Task[]>()).toEqual([]);
  });

  it("can be your own, and a subtask of another", async () => {
    const own = await jane.use<{ task: string }>("create_task", { title: "Buy seeds" });
    expect(await jane.use("my_tasks")).toMatchObject({ total: 1, tasks: [{ task: own.task }] });
    await fixture.addTask("Feed the hampter");
    await jane.use("create_task", { project: "DEV", title: "Find the bowl", parent: "DEV-1" });
    expect(await jane.use("get_task", { task: "DEV-1" })).toMatchObject({
      subtasks: [{ task: "DEV-2", title: "Find the bowl" }],
    });
  });

  it("are filtered and shown in pages", async () => {
    await fixture.addTask("One", { assigneeIds: [fixture.john.id], dueDate: "2027-01-01" });
    await fixture.addTask("Two", { dueDate: "2027-02-01" });
    await fixture.addTask("Three", { completed: true });
    const titles = async (input: object) => {
      const { tasks } = await jane.use<{ tasks: Task[] }>("list_tasks", {
        project: "DEV",
        ...input,
      });
      return tasks.map(({ title }) => title);
    };
    expect(await titles({})).toEqual(["One", "Two"]);
    expect(await titles({ state: "completed" })).toEqual(["Three"]);
    expect(await titles({ assignee: "John Doe" })).toEqual(["One"]);
    expect(await titles({ assignee: "nobody" })).toEqual(["Two"]);
    expect(await titles({ assignee: "me" })).toEqual([]);
    expect(await titles({ dueBefore: "2027-01-15" })).toEqual(["One"]);
    expect(await titles({ text: "tw" })).toEqual(["Two"]);
    expect(await titles({ sprint: "backlog", limit: 1, offset: 1 })).toEqual(["Two"]);
  });

  it("are changed, completed and commented on", async () => {
    await fixture.addTask("Feed the hampter", { priority: "low", dueDate: "2027-01-01" });
    const changes = { task: "DEV-1", title: "Feed it", dueDate: null, completed: true };
    const changed = await jane.use("update_task", changes);
    expect(changed).toMatchObject({ title: "Feed it", state: "completed", priority: "low" });
    expect(changed).not.toHaveProperty("dueDate");
    await jane.use("comment_on_task", { task: "DEV-1", text: "Done, @John Doe" });
    expect(await jane.use("get_task", { task: "http://localhost/tasks/DEV-1" })).toMatchObject({
      comments: [{ by: "Jane Doe", text: "Done, @John Doe" }],
    });
    expect(await fixture.inbox(fixture.john)).toHaveLength(1);
  });

  it("are found, open and completed", async () => {
    await fixture.addTask("Feed the hampter");
    await fixture.addTask("Weigh the hampter", { completed: true });
    const { tasks } = await jane.use<{ tasks: object[] }>("search", { query: "hampter" });
    expect(tasks).toHaveLength(2);
    expect(tasks).toContainEqual(expect.objectContaining({ task: "DEV-1", state: "open" }));
    expect(tasks).toContainEqual(expect.objectContaining({ task: "DEV-2", state: "completed" }));
  });

  it("have their custom fields filled in", async () => {
    const options = ["Small", "Large"].map((name) => ({ name, color: "#ff0000" }));
    const made = await add("fields", { name: "Size", type: "single_select", options });
    expect(made.json<Field>().name).toBe("Size");
    await add("fields", { name: "Feeders", type: "people" });
    await fixture.addTask("Feed the hampter");
    await jane.use("set_task_field", { task: "DEV-1", field: "Size", value: "large" });
    await jane.use("set_task_field", { task: "DEV-1", field: "Feeders", value: ["me", "John"] });
    expect(await jane.use("get_task", { task: "DEV-1" })).toMatchObject({
      fields: { Size: "Large", Feeders: ["Jane Doe", "John Doe"] },
    });
    const wrong = { task: "DEV-1", field: "Size", value: "Huge" };
    expect(await jane.problem("set_task_field", wrong)).toBe(
      'No option called "Huge". There is: "Small", "Large".',
    );
  });

  it("stay hidden when you can't see them", async () => {
    await fixture.call(fixture.john, "POST", "/api/projects", {
      name: "Secret",
      key: "SEC",
      color: "#7c5cff",
    });
    expect(await jane.problem("list_tasks", { project: "SEC" })).toMatch(/not found/i);
    expect(await jane.problem("get_task", { task: "SEC-1" })).toBe("Task not found");
    expect(await jane.problem("get_task", { task: "hampter" })).toContain("such as DEV-42");
    expect(await jane.use("list_projects")).toHaveLength(1);
  });
});

describe("notes", () => {
  it("are made in a folder, read, found and changed", async () => {
    await fixture.call(fixture.jane, "POST", "/api/vault/folders", { name: "Docs" });
    const input = { vault: "own", title: "Hampters", content: "They like seeds.", folder: "docs" };
    const { note, url } = await jane.use<{ note: string; url: string }>("create_note", input);
    expect(url).toMatch(/\/vault\/shared\/[\w-]+\?note=/);
    expect(await jane.use("list_notes", { vault: "own" })).toEqual({
      folders: ["Docs"],
      notes: [{ note, title: "Hampters", folder: "Docs" }],
    });

    await jane.use("update_note", { vault: "own", note: "Hampters", append: "And sleep." });
    await jane.use("update_note", {
      vault: "own",
      note,
      title: "All about hampters",
      replace: { find: "seeds", with: "carrots" },
    });
    const opened = await jane.use<{ version: number }>("get_note", { vault: "own", note });
    expect(opened).toMatchObject({
      title: "All about hampters",
      content: "They like carrots.\n\nAnd sleep.",
    });
    expect(await jane.use("search", { query: "carrots" })).toMatchObject({
      notes: [{ note, title: "All about hampters" }],
    });

    const whole = { vault: "own", note, content: "Gone" };
    expect(await jane.problem("update_note", whole)).toContain("Give the version");
    const stale = { ...whole, version: opened.version - 1 };
    expect(await jane.problem("update_note", stale)).toContain("changed somewhere else");
    await jane.use("update_note", { ...whole, version: opened.version });
    const missing = { vault: "own", note, replace: { find: "seeds", with: "" } };
    expect(await jane.problem("update_note", missing)).toContain("isn't in the note");
  });

  it("get diagrams on their canvas, which can be changed after", async () => {
    const { note } = await jane.use<{ note: string }>("create_note", {
      vault: "project:DEV",
      title: "Plan",
    });
    const on = { vault: "project:DEV", note, kind: "flow" };
    const first = await jane.use<{ diagram: string }>("draw_diagram", { ...on, code: "A > B" });
    const second = await jane.use<{ diagram: string }>("draw_diagram", { ...on, code: "C > D" });
    await jane.use("draw_diagram", { ...on, code: "A > E", diagram: first.diagram });
    const { diagrams } = await jane.use<{ diagrams: object[] }>("get_note", {
      vault: on.vault,
      note,
    });
    expect(diagrams).toHaveLength(2);
    expect(diagrams).toContainEqual({ diagram: first.diagram, kind: "flow", code: "A > E" });
    expect(diagrams).toContainEqual({ diagram: second.diagram, kind: "flow", code: "C > D" });
    const gone = { ...on, code: "A > B", diagram: "hampter" };
    expect(await jane.problem("draw_diagram", gone)).toContain("isn't on this note");
  });

  it("are in every vault you can see, and no other", async () => {
    const john = mcpClient(fixture, await makeToken(fixture, fixture.john));
    const { note } = await jane.use<{ note: string }>("create_note", {
      vault: "project:DEV",
      title: "Plan",
    });
    expect(await john.use("get_note", { vault: "project:dev", note })).toMatchObject({
      title: "Plan",
    });
    const vaults = await john.use<{ vault: string }[]>("list_vaults");
    expect(vaults.map(({ vault }) => vault)).toEqual(["own", "workspace", "project:DEV"]);
    await jane.use("create_note", { vault: "own", title: "Diary" });
    const found = await jane.use<{ notes: { vault: string }[] }>("search", { query: "diary" });
    const vault = found.notes[0]?.vault ?? "";
    expect(await john.problem("list_notes", { vault })).toMatch(/not found/i);
    expect(await john.problem("list_notes", { vault: "team:Design" })).toContain("No team called");
  });
});
