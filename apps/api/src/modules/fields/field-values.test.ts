import type { FieldChoice, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fieldsFixture } from "./fields-fixture.js";

let fixture: Awaited<ReturnType<typeof fieldsFixture>>;

const RED = "#ef4444";

beforeEach(async () => {
  fixture = await fieldsFixture();
});

afterEach(async () => {
  await fixture.server.app.close();
});

describe("custom field values", () => {
  it("stores a value that fits the type and refuses one that doesn't", async () => {
    const { createField, setValue, john } = fixture;
    const stage = await createField({
      name: "Stage",
      type: "single_select",
      options: [{ name: "Design", color: RED }],
    });
    const design = stage.options[0]?.id;
    const people = await createField({ name: "Reviewers", type: "people" });
    const start = await createField({ name: "Start", type: "date" });
    const cost = await createField({ name: "Cost", type: "number" });
    const timer = await createField({ name: "Time spent", type: "timer" });

    const good = [
      [stage.id, design],
      [people.id, [john.id]],
      [start.id, "2027-01-04"],
      [cost.id, 12.5],
      [timer.id, { seconds: 90, startedAt: null }],
    ] as const;
    for (const [id, value] of good) {
      expect((await setValue(1, id, value)).statusCode).toBe(200);
    }
    const saved = await setValue(1, cost.id, 13);
    expect(saved.json<Task>().fields).toEqual({
      [stage.id]: design,
      [people.id]: [john.id],
      [start.id]: "2027-01-04",
      [cost.id]: 13,
      [timer.id]: { seconds: 90, startedAt: null },
    });

    const bad = [
      [stage.id, "f0f0f0f0-0000-4000-8000-000000000000"],
      [people.id, ["f0f0f0f0-0000-4000-8000-000000000000"]],
      [start.id, "next week"],
      [cost.id, "twelve"],
      [timer.id, { seconds: -1, startedAt: null }],
    ] as const;
    for (const [id, value] of bad) {
      expect((await setValue(1, id, value)).statusCode).toBe(400);
    }
    const cleared = await setValue(1, cost.id, null);
    expect(cleared.json<Task>().fields[cost.id]).toBeUndefined();
    expect((await setValue(99, cost.id, 1)).statusCode).toBe(404);
  });

  it("refuses values for fields that work out their own", async () => {
    const { createField, setValue } = fixture;
    const ticket = await createField({ name: "Ticket", type: "id" });
    const days = await createField({
      name: "Days",
      type: "formula",
      config: { expression: "1 + 1" },
    });
    expect((await setValue(1, ticket.id, 5)).statusCode).toBe(400);
    expect((await setValue(1, days.id, 5)).statusCode).toBe(400);
  });

  it("numbers tasks for ID fields, existing ones first and new ones as they come", async () => {
    const { createField, call, jane, task } = fixture;
    const ticket = await createField({ name: "Ticket", type: "id", config: { prefix: "HAM" } });
    await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Feed the hampter" });
    expect((await task(1)).fields[ticket.id]).toBe(1);
    expect((await task(2)).fields[ticket.id]).toBe(2);
    expect((await task(3)).fields[ticket.id]).toBe(3);
  });

  it("works out formulas, with rollups over subtasks", async () => {
    const { createField, call, jane, setValue, task } = fixture;
    const points = await createField({ name: "Points", type: "number" });
    const total = await createField({
      name: "Total",
      type: "formula",
      config: { expression: `Add({field:${points.id}}, Rollup({field:${points.id}}))` },
    });
    const due = await createField({
      name: "Review on",
      type: "formula",
      config: { expression: "DateAdd({dueDate}, 2)" },
    });
    const first = await task(1);
    await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Draft", parentId: first.id });
    await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Edit", parentId: first.id });
    await call(jane, "PATCH", "/api/projects/DEV/tasks/1", { dueDate: "2027-01-04" });
    await setValue(1, points.id, 1);
    await setValue(3, points.id, 2);
    await setValue(4, points.id, 3);
    const fields = (await task(1)).fields;
    expect(fields[total.id]).toBe(6);
    expect(fields[due.id]).toBe("2027-01-06");
  });

  it("points to tasks and looks up what they hold", async () => {
    const { createField, call, jane, setValue, task } = fixture;
    const blockedBy = await createField({
      name: "Blocked by",
      type: "reference",
      config: { source: "tasks" },
    });
    const blockerTitle = await createField({
      name: "Blocker",
      type: "lookup",
      config: { referenceFieldId: blockedBy.id, target: "title" },
    });
    const blockerDone = await createField({
      name: "Blocker done",
      type: "lookup",
      config: { referenceFieldId: blockedBy.id, target: "completed" },
    });
    const choices = await call(jane, "GET", "/api/fields/choices?source=tasks&q=login");
    expect(choices.json<FieldChoice[]>()).toEqual([
      { id: (await task(2)).id, label: "DEV-2 Fix the login" },
    ]);
    const second = await task(2);
    expect((await setValue(1, blockedBy.id, [second.id])).statusCode).toBe(200);
    await call(jane, "PATCH", "/api/projects/DEV/tasks/2", { completed: true });
    const first = await task(1);
    expect(first.fields[blockerTitle.id]).toEqual(["Fix the login"]);
    expect(first.fields[blockerDone.id]).toEqual(["true"]);
    expect(first.fieldLabels).toEqual({ [second.id]: "DEV-2 Fix the login" });

    await call(jane, "DELETE", "/api/projects/DEV/tasks/2");
    expect((await task(1)).fields).toEqual({});
  });

  it("offers projects and teams the person can see", async () => {
    const { call, jane, john } = fixture;
    await call(jane, "POST", "/api/projects", { name: "Hampter", key: "HAM", color: "#7c5cff" });
    const forJohn = await call(john, "GET", "/api/fields/choices?source=projects");
    expect(forJohn.json<FieldChoice[]>().map((choice) => choice.label)).toEqual(["Devidian"]);
    const forJane = await call(jane, "GET", "/api/fields/choices?source=projects&q=ham");
    expect(forJane.json<FieldChoice[]>().map((choice) => choice.label)).toEqual(["Hampter"]);
    const teams = await call(jane, "GET", "/api/fields/choices?source=teams");
    expect(teams.statusCode).toBe(200);
    const bad = await call(jane, "GET", "/api/fields/choices?source=goals");
    expect(bad.statusCode).toBe(400);
  });
});
