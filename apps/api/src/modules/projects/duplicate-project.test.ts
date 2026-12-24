import type { Field, Note, OpenNote, Project, Task, Vault } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const ALL = ["sections", "labels", "fields", "tasks", "dates", "assignees", "notes"];

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

function duplicate(changes: object = {}, actor: TestUser = world.jane) {
  const body = { name: "Devidian copy", key: "COPY", color: "#22c55e", parts: ALL };
  return world.call(actor, "POST", "/api/projects/DEV/duplicate", { ...body, ...changes });
}

const read = async <T>(url: string) => (await world.call(world.jane, "GET", url)).json<T>();

async function tasksOf(key: string) {
  const tasks = await read<Task[]>(`/api/projects/${key}/tasks?filter=all`);
  return (title: string) => tasks.find((task) => task.title === title);
}

describe("duplicating a project", () => {
  it("copies the tasks with the same dates and leaves the variables alone", async () => {
    await world.addTask("Buy hay", { startDate: "2026-12-01", dueDate: "2026-12-03" });
    await world.addTask("Clean {{project}}", {
      dueDate: "2026-12-10",
      description: "For {{client}} on {{startdate}}",
      assigneeIds: [world.john.id],
      completed: true,
    });
    const made = await duplicate({ memberIds: [world.john.id] });
    expect(made.statusCode).toBe(201);
    expect(made.json<Project>()).toMatchObject({
      key: "COPY",
      color: "#22c55e",
      memberIds: expect.arrayContaining([world.jane.id, world.john.id]) as string[],
      createdById: world.jane.id,
    });

    const copied = await tasksOf("COPY");
    expect(copied("Buy hay")).toMatchObject({ startDate: "2026-12-01", dueDate: "2026-12-03" });
    expect(copied("Clean {{project}}")).toMatchObject({
      dueDate: "2026-12-10",
      description: "For {{client}} on {{startdate}}",
      assignees: [{ id: world.john.id }],
      completedAt: null,
    });
    expect(await world.inbox(world.john)).toHaveLength(1);
  });

  it("moves the dates to a new start date", async () => {
    await world.addTask("Buy hay", { dueDate: "2026-12-01" });
    await world.addTask("Clean the cage", { dueDate: "2026-12-10" });
    await duplicate({ startDate: "2027-03-01" });
    const copied = await tasksOf("COPY");
    expect(copied("Buy hay")?.dueDate).toBe("2027-03-01");
    expect(copied("Clean the cage")?.dueDate).toBe("2027-03-10");
  });

  it("keeps a date in a field when no task has one of its own", async () => {
    const field = (
      await world.call(world.jane, "POST", "/api/projects/DEV/fields", {
        name: "Day",
        type: "date",
      })
    ).json<Field>();
    const hay = await world.addTask("Buy hay");
    const url = `/api/projects/DEV/tasks/${String(hay.number)}/fields/${field.id}`;
    await world.call(world.jane, "PUT", url, { value: "2026-12-05" });
    await duplicate();
    const copied = await tasksOf("COPY");
    expect(JSON.stringify(copied("Buy hay"))).toContain("2026-12-05");
  });

  it("goes without the tasks when they are not picked", async () => {
    await world.addTask("Buy hay");
    await world.call(world.jane, "POST", "/api/projects/DEV/sections", { name: "To do" });
    await duplicate({ parts: ["sections"] });
    expect(await read("/api/projects/COPY/tasks?filter=all")).toEqual([]);
    expect(await read("/api/projects/COPY/sections")).toMatchObject([{ name: "To do" }]);
  });

  it("copies the vault, which then goes its own way", async () => {
    const base = "/api/projects/DEV/vault/notes";
    const made = await world.call(world.jane, "POST", base, { title: "{{project}} rules" });
    const note = made.json<Note>();
    const url = `${base}/${note.id}/content`;
    await world.call(world.jane, "PUT", url, { content: "Of {{client}}", version: 1 });
    await duplicate();
    await world.call(world.jane, "PUT", url, { content: "Changed", version: 2 });

    const { notes } = await read<Vault>("/api/projects/COPY/vault");
    expect(notes.map(({ title }) => title)).toEqual(["{{project}} rules"]);
    const copy = await read<OpenNote>(`/api/projects/COPY/vault/notes/${notes[0]?.id ?? ""}`);
    expect(copy.content).toBe("Of {{client}}");
  });

  it("needs a free key and a project you can see", async () => {
    expect((await duplicate({ key: "DEV" })).statusCode).toBe(409);
    expect((await duplicate({ parts: ["everything"] })).statusCode).toBe(400);
    const other = await addUser(world, "Hampter", "admin");
    expect((await duplicate({}, other)).statusCode).toBe(404);
    const guest = await addUser(world, "Hampter Guest", "guest");
    expect((await duplicate({}, guest)).statusCode).toBe(403);
  });
});
