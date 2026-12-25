import type { Label, Task, TaskImport } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const URL = "/api/projects/DEV/task-file";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const fileOf = (tasks: unknown[], sections: string[] = []) => ({
  format: "devidian-tasks",
  version: 1,
  sections,
  tasks,
});

function send(file: unknown, dryRun = false, url = URL, actor: TestUser = world.jane) {
  return world.call(actor, "POST", url, { file, dryRun });
}

const tasksOf = async (key = "DEV") =>
  (await world.call(world.jane, "GET", `/api/projects/${key}/tasks?filter=all`)).json<Task[]>();

describe("tasks in a file", () => {
  it("go out and come back the same in another project", async () => {
    const { john } = world;
    const email = john.email;
    const tasks = [
      { title: "Loose" },
      {
        title: "Clean the cage",
        description: "With **hay**",
        section: "To do",
        assignees: [email],
        labels: ["Bug", "Pets"],
        startDate: "2027-01-01",
        dueDate: "2027-01-03",
        dueTime: "09:30",
        priority: "high",
        estimate: 3,
        subtasks: [{ title: "Buy hay", completed: true }],
      },
    ];
    const sent = await send(fileOf(tasks, ["To do", "Done"]));
    expect(sent.json<TaskImport>()).toMatchObject({ tasks: 2, subtasks: 1, skipped: [] });
    expect(sent.json<TaskImport>().sections).toEqual(["To do", "Done"]);

    const made = await tasksOf();
    expect(made.find(({ title }) => title === "Clean the cage")).toMatchObject({
      number: 2,
      assignees: [{ id: john.id }],
      dueDate: "2027-01-03",
      dueTime: "09:30",
      priority: "high",
      estimate: 3,
      completed: false,
    });
    const parent = made.find(({ title }) => title === "Clean the cage")?.id;
    expect(made.find(({ title }) => title === "Buy hay")).toMatchObject({
      number: 3,
      parentId: parent,
      completed: true,
    });
    expect(await world.inbox(john)).toEqual([]);
    expect((await world.addTask("Next")).number).toBe(4);

    const out = await world.call(world.jane, "GET", URL);
    expect(out.headers["content-disposition"]).toContain("Devidian.json");
    const file = out.json<{ tasks: { title: string }[] }>();
    file.tasks = file.tasks.filter(({ title }) => title !== "Next");
    await world.call(world.jane, "POST", "/api/projects", {
      name: "Cage",
      key: "CAGE",
      color: "#22c55e",
      memberIds: [john.id],
    });
    await send(file, false, "/api/projects/CAGE/task-file");
    const again = await world.call(world.jane, "GET", "/api/projects/CAGE/task-file");
    expect(again.json()).toEqual(file);
  });

  it("tell first what would happen, and change nothing", async () => {
    const file = fileOf([{ title: "Hay", section: "New", labels: ["Fresh"] }]);
    expect((await send(file, true)).json<TaskImport>()).toEqual({
      tasks: 1,
      subtasks: 0,
      sections: ["New"],
      labels: ["Fresh"],
      skipped: [],
    });
    expect(await tasksOf()).toEqual([]);
  });

  it("skip what is wrong and use what is there already", async () => {
    await world.call(world.jane, "POST", "/api/projects/DEV/sections", { name: "To do" });
    const [label] = (await world.call(world.jane, "GET", "/api/projects/DEV/labels")).json<
      Label[]
    >();
    const file = fileOf([
      { title: "Good", section: "to DO", labels: [label?.name.toUpperCase()] },
      { title: "Bad date", dueDate: "tomorrow" },
      { description: "No title" },
      { title: "Who", assignees: ["nobody@example.com"], subtasks: [{ title: "" }, "x"] },
    ]);
    const result = (await send(file)).json<TaskImport>();
    expect(result).toMatchObject({ tasks: 2, subtasks: 0, sections: [], labels: [] });
    expect(result.skipped.map(({ task }) => task).sort()).toEqual([
      "Bad date",
      "Task 3",
      "Who",
      "Who › subtask 1",
      "Who › subtask 2",
    ]);
    expect((await tasksOf()).find(({ title }) => title === "Good")?.labels).toMatchObject([
      { id: label?.id },
    ]);
  });

  it("refuse another kind of file and a project you can't see", async () => {
    expect((await send({ hampter: true })).statusCode).toBe(400);
    expect((await send({ ...fileOf([]), version: 2 })).statusCode).toBe(400);
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", { memberIds: [world.jane.id] });
    expect((await send(fileOf([]), false, URL, world.john)).statusCode).toBe(404);
    expect((await world.call(world.john, "GET", URL)).statusCode).toBe(404);
  });
});
