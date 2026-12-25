import type { MyTasks, SavedView, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const input = { name: "Overdue", layout: "list", settings: { due: "overdue" }, shared: false };
const save = async (actor: TestUser, changes: object = {}) =>
  (await world.call(actor, "POST", "/api/views", { ...input, ...changes })).json<SavedView>();
const names = async (actor: TestUser) =>
  (await world.call(actor, "GET", "/api/views")).json<SavedView[]>().map(({ name }) => name);
const tasksOf = async (actor: TestUser, filter = "all") =>
  (await world.call(actor, "GET", `/api/views/tasks?filter=${filter}`)).json<MyTasks>().tasks;

describe("saved views", () => {
  it("are yours until you share them", async () => {
    const view = await save(world.jane);
    expect(view).toMatchObject({ ...input, createdBy: { name: "Jane Doe" }, canManage: true });
    expect(await names(world.john)).toEqual([]);
    const url = `/api/views/${view.id}`;
    expect((await world.call(world.john, "PATCH", url, { name: "Mine" })).statusCode).toBe(404);

    await world.call(world.jane, "PATCH", url, { shared: true });
    expect(await names(world.john)).toEqual(["Overdue"]);
    expect((await world.call(world.john, "PATCH", url, { name: "Mine" })).statusCode).toBe(403);
    expect((await world.call(world.john, "DELETE", url)).statusCode).toBe(403);
  });

  it("can be changed and removed by their maker, and by an admin once shared", async () => {
    const view = await save(world.john, { shared: true });
    const url = `/api/views/${view.id}`;
    const changes = { layout: "board", settings: { sort: "due" } };
    const changed = await world.call(world.john, "PATCH", url, changes);
    expect(changed.json()).toMatchObject({ name: "Overdue", ...changes });
    expect((await world.call(world.jane, "DELETE", url)).statusCode).toBe(204);
    expect(await names(world.john)).toEqual([]);
  });

  it("refuses what isn't a view", async () => {
    const bad = [{ name: " " }, { layout: "pie" }, { settings: { long: "x".repeat(20_001) } }];
    for (const changes of bad) {
      const made = await world.call(world.jane, "POST", "/api/views", { ...input, ...changes });
      expect(made.statusCode).toBe(400);
    }
    expect((await world.call(world.jane, "DELETE", "/api/views/nope")).statusCode).toBe(404);
  });
});

describe("the tasks of every project", () => {
  it("are those in projects you see, each once", async () => {
    const project = { name: "Cage", key: "CAGE", color: "#22c55e" };
    await world.call(world.jane, "POST", "/api/projects", project);
    const cage = await world.call(world.jane, "POST", "/api/projects/CAGE/tasks", {
      title: "Clean",
    });
    const shared = await world.addTask("Buy hay");
    await world.call(world.jane, "PUT", `/api/tasks/${shared.id}/projects/CAGE`, {});
    expect((await tasksOf(world.jane)).map(({ title }) => title).sort()).toEqual([
      "Buy hay",
      "Clean",
    ]);
    const [johns, ...rest] = await tasksOf(world.john);
    expect(rest).toEqual([]);
    // John doesn't get to know about the other project.
    expect(johns).toMatchObject({ title: "Buy hay", projects: [{ key: "DEV" }] });

    const { number } = cage.json<Task>();
    const url = `/api/projects/CAGE/tasks/${String(number)}`;
    await world.call(world.jane, "PATCH", url, { completed: true });
    expect(await tasksOf(world.jane, "incomplete")).toHaveLength(1);
    await world.call(world.jane, "PATCH", "/api/projects/CAGE", { archived: true });
    expect(await tasksOf(world.jane, "completed")).toEqual([]);
  });

  it("leaves out your own tasks without a project, and guests", async () => {
    await world.call(world.jane, "GET", "/api/my-tasks");
    expect(await tasksOf(world.jane)).toEqual([]);
    const guest = await addUser(world, "Hampter", "guest");
    expect((await world.call(guest, "GET", "/api/views/tasks")).statusCode).toBe(403);
  });
});
