import type { Field } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fieldsFixture } from "./fields-fixture.js";

let fixture: Awaited<ReturnType<typeof fieldsFixture>>;

const RED = "#ef4444";
const BLUE = "#3b82f6";

beforeEach(async () => {
  fixture = await fieldsFixture();
});

afterEach(async () => {
  await fixture.server.app.close();
});

describe("custom fields", () => {
  it("creates a field of every type with its own settings", async () => {
    const { createField, call, jane } = fixture;
    const reference = await createField({
      name: "Blocked by",
      type: "reference",
      config: { source: "tasks" },
    });
    const inputs = [
      { name: "Stage", type: "single_select", options: [{ name: "Design", color: RED }] },
      { name: "Platforms", type: "multi_select", options: [{ name: "Web", color: BLUE }] },
      { name: "Start", type: "date" },
      { name: "Reviewers", type: "people" },
      { name: "Blocker", type: "lookup", config: { referenceFieldId: reference.id } },
      { name: "Notes", type: "text" },
      { name: "Cost", type: "number", config: { number: { format: "currency", decimals: 2 } } },
      {
        name: "Days left",
        type: "formula",
        config: { expression: "DateSubtract({dueDate}, {today})" },
      },
      { name: "Ticket", type: "id", config: { prefix: "HAM" } },
      { name: "Time spent", type: "timer" },
    ];
    for (const input of inputs) {
      await createField(input);
    }
    const list = (await call(jane, "GET", "/api/projects/DEV/fields")).json<Field[]>();
    expect(list.map((field) => field.name)).toEqual([
      "Blocked by",
      ...inputs.map((input) => input.name),
    ]);
    const byName = new Map(list.map((field) => [field.name, field]));
    expect(byName.get("Stage")?.options).toMatchObject([{ name: "Design", color: RED }]);
    expect(byName.get("Blocker")?.config).toEqual({
      referenceFieldId: reference.id,
      target: "title",
    });
    expect(byName.get("Cost")?.config.number).toMatchObject({
      format: "currency",
      decimals: 2,
      currency: "EUR",
    });
    expect(byName.get("Ticket")?.config).toEqual({ prefix: "HAM" });
    expect(byName.get("Time spent")?.config).toEqual({ timerFormat: "hm" });
    expect(byName.get("Notes")?.options).toEqual([]);
  });

  it("refuses settings that don't fit the type", async () => {
    const { call, jane, createField } = fixture;
    const number = await createField({ name: "Points", type: "number" });
    const bad = [
      { name: "Stage", type: "single_select" },
      { name: "Link", type: "reference" },
      { name: "Lookup", type: "lookup", config: { referenceFieldId: number.id } },
      { name: "Broken", type: "formula", config: { expression: "Add(1" } },
      { name: "Unknown", type: "formula", config: { expression: "{nope} + 1" } },
      { name: "", type: "text" },
      { name: "Odd", type: "colour" },
    ];
    for (const input of bad) {
      const response = await call(jane, "POST", "/api/projects/DEV/fields", input);
      expect(response.statusCode, input.name).toBe(400);
    }
    const missing = await call(jane, "POST", "/api/projects/NOPE/fields", {
      name: "Notes",
      type: "text",
    });
    expect(missing.statusCode).toBe(404);
  });

  it("shares library fields with other projects and keeps them when a project drops them", async () => {
    const { call, jane, createField } = fixture;
    await call(jane, "POST", "/api/projects", { name: "Hampter", key: "HAM", color: "#7c5cff" });
    const shared = await createField({ name: "Effort", type: "number", inLibrary: true });
    await createField({ name: "Private notes", type: "text" });

    const library = (await call(jane, "GET", "/api/fields/library?q=eff")).json<Field[]>();
    expect(library.map((field) => field.name)).toEqual(["Effort"]);
    expect((await call(jane, "GET", "/api/fields/library?q=notes")).json<Field[]>()).toEqual([]);

    const added = await call(jane, "PUT", `/api/projects/HAM/fields/${shared.id}`);
    expect(added.statusCode).toBe(200);
    const ham = (await call(jane, "GET", "/api/projects/HAM/fields")).json<Field[]>();
    expect(ham.map((field) => field.name)).toEqual(["Effort"]);

    expect((await call(jane, "DELETE", `/api/projects/HAM/fields/${shared.id}`)).statusCode).toBe(
      204,
    );
    expect((await call(jane, "DELETE", `/api/projects/DEV/fields/${shared.id}`)).statusCode).toBe(
      204,
    );
    expect((await call(jane, "GET", "/api/fields/library")).json<Field[]>()).toHaveLength(1);
  });

  it("deletes a field and its values when its last project drops it", async () => {
    const { call, jane, createField, setValue, task } = fixture;
    const notes = await createField({ name: "Notes", type: "text" });
    await setValue(1, notes.id, "Ask hampter");
    expect((await call(jane, "DELETE", `/api/projects/DEV/fields/${notes.id}`)).statusCode).toBe(
      204,
    );
    expect((await task(1)).fields).toEqual({});
    const again = await call(jane, "PUT", `/api/projects/DEV/fields/${notes.id}`);
    expect(again.statusCode).toBe(404);
    const patch = await call(jane, "PATCH", `/api/fields/${notes.id}`, { name: "Gone" });
    expect(patch.statusCode).toBe(404);
  });

  it("edits a field, keeping the values of options that stay", async () => {
    const { call, jane, createField, setValue, task } = fixture;
    const stage = await createField({
      name: "Stage",
      type: "multi_select",
      options: [
        { name: "Design", color: RED },
        { name: "Build", color: BLUE },
      ],
    });
    const [design, build] = stage.options.map((option) => option.id);
    await setValue(1, stage.id, [design, build]);
    await setValue(2, stage.id, [design]);

    const response = await call(jane, "PATCH", `/api/fields/${stage.id}`, {
      name: "Phase",
      options: [
        { id: build, name: "Building", color: BLUE },
        { name: "Ship", color: RED },
      ],
    });
    expect(response.statusCode).toBe(200);
    const updated = response.json<Field>();
    expect(updated.name).toBe("Phase");
    expect(updated.options.map((option) => option.name)).toEqual(["Building", "Ship"]);
    expect(updated.options[0]?.id).toBe(build);
    expect((await task(1)).fields).toEqual({ [stage.id]: [build] });
    expect((await task(2)).fields).toEqual({});

    const emptied = await call(jane, "PATCH", `/api/fields/${stage.id}`, { options: [] });
    expect(emptied.statusCode).toBe(400);
  });
});
