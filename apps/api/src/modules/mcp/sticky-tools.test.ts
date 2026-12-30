import type { StickyBoard, Task } from "@devidian/shared";
import { afterEach, beforeEach, expect, it } from "vitest";
import { makeToken, mcpClient } from "../../testing/mcp-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
} from "../../testing/notifications-fixture.js";

let fixture: NotificationsFixture;
let jane: ReturnType<typeof mcpClient>;

interface ShownBoard {
  sections: { name: string; notes: { note: string; text: string }[] }[];
  notesOutsideSections: { text: string }[];
}

beforeEach(async () => {
  fixture = await notificationsFixture();
  jane = mcpClient(fixture, await makeToken(fixture, fixture.jane));
});

afterEach(async () => {
  await fixture.app.close();
});

const retro = { project: "DEV", board: "Retro" };
const makeRetro = () =>
  jane.use<{ board: string }>("create_sticky_board", {
    project: "dev",
    name: "Retro",
    layout: "retro",
  });
const texts = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ text: `Seed ${String(index + 1)}` }));

async function saved(id: string) {
  const url = `/api/projects/DEV/stickies/boards/${id}`;
  return (await fixture.call(fixture.jane, "GET", url)).json<StickyBoard>();
}

it("puts notes in a section, without one on top of another", async () => {
  const { board: id } = await makeRetro();
  const notes = [{ text: "Fresh hay", color: "green" }, ...texts(12)];
  await jane.use("add_sticky_notes", { ...retro, section: "went well", notes });
  await jane.use("add_sticky_notes", { ...retro, section: "Went well", notes: texts(1) });
  const shown = await jane.use<ShownBoard>("get_sticky_board", retro);
  expect(shown.sections.map(({ notes: list }) => list.length)).toEqual([14, 0, 0]);
  expect(shown.sections[0]?.notes[0]).toMatchObject({
    text: "Fresh hay",
    color: "green",
    author: "Jane Doe",
  });
  const board = await saved(id);
  expect(new Set(board.notes.map(({ x, y }) => `${String(x)} ${String(y)}`)).size).toBe(14);
  // It grew, as so many didn't fit.
  expect(board.sections[0]?.height).toBeGreaterThan(720);
});

it("changes a note, moves it and makes a task of it", async () => {
  await makeRetro();
  await jane.use("add_sticky_notes", { ...retro, notes: [{ text: "Oil the wheel" }] });
  const before = await jane.use<ShownBoard>("get_sticky_board", retro);
  expect(before.notesOutsideSections).toMatchObject([{ text: "Oil the wheel" }]);
  const { notes } = await jane.use<{ notes: { note: string }[] }>("add_sticky_notes", {
    ...retro,
    section: "Went well",
    notes: [{ text: "Clean the cage" }],
  });
  const note = notes[0]?.note ?? "";
  const change = { note, text: "Clean the cage\nWith soap", section: "Actions" };
  await jane.use("update_sticky_note", { ...retro, ...change });
  const after = await jane.use<ShownBoard>("get_sticky_board", retro);
  expect(after.sections.map(({ notes: list }) => list.length)).toEqual([0, 0, 1]);

  const made = await jane.use("make_tasks_from_stickies", { ...retro, notes: [note] });
  expect(made).toEqual([{ note, task: "DEV-1", title: "Clean the cage" }]);
  const tasks = await fixture.call(fixture.jane, "GET", "/api/projects/DEV/tasks");
  expect(tasks.json<Task[]>()).toMatchObject([{ description: "With soap" }]);
});

it("makes a board with sections of your own, and says what is there when a name is wrong", async () => {
  const made = await jane.use("create_sticky_board", {
    project: "DEV",
    name: "Ideas",
    sections: ["Food", "Toys"],
  });
  expect(made).toMatchObject({ sections: ["Food", "Toys"] });
  const wrong = { project: "DEV", board: "Ideas", notes: texts(1) };
  expect(await jane.problem("add_sticky_notes", { ...wrong, section: "Naps" })).toBe(
    'No section called "Naps". There is: "Food", "Toys".',
  );
  expect(
    await jane.problem("add_sticky_notes", { ...wrong, notes: [{ text: "Hay", color: "gold" }] }),
  ).toContain('No colour called "gold". There is: "yellow"');
  expect(await jane.use("list_sticky_boards", { project: "DEV" })).toMatchObject({
    boards: [{ name: "Ideas", notes: 0 }],
  });
});
