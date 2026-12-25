import {
  DEFAULT_STICKY_COLORS,
  type ChangeStickyBoardInput,
  type Sprint,
  type StickyBoard,
  type StickyBoards,
  type StickyLayout,
  type Task,
  type TaskSticky,
} from "@devidian/shared";
import { eq, stickyNote } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const URL = "/api/projects/DEV/stickies";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const create = async (layout: StickyLayout = "blank") =>
  (
    await world.call(world.jane, "POST", `${URL}/boards`, { name: "Retro", layout })
  ).json<StickyBoard>();
const read = async ({ id }: StickyBoard) =>
  (await world.call(world.jane, "GET", `${URL}/boards/${id}`)).json<StickyBoard>();
const change = (actor: TestUser, { id }: StickyBoard, changes: Partial<ChangeStickyBoardInput>) =>
  world.call(actor, "POST", `${URL}/boards/${id}/changes`, changes);
const note = (text: string) => ({
  id: crypto.randomUUID(),
  text,
  color: "pink",
  x: 10,
  y: 20,
  z: 1,
});
const makeTasks = (board: StickyBoard, noteIds: string[], sprintId: string | null = null) =>
  world.call(world.jane, "POST", `${URL}/boards/${board.id}/tasks`, { noteIds, sprintId });

describe("sticky boards", () => {
  it("start with the sections of their layout", async () => {
    const board = await create("retro");
    expect(board.sections.map(({ name, actions }) => [name, actions])).toEqual([
      ["Went well", false],
      ["Could be better", false],
      ["Actions", true],
    ]);
    await create();
    const url = `${URL}/boards/${board.id}`;
    const changed = await world.call(world.john, "PATCH", url, { name: "R1", handwriting: false });
    expect(changed.json()).toMatchObject({ name: "R1", handwriting: false });
    const { boards } = (await world.call(world.john, "GET", URL)).json<StickyBoards>();
    expect(boards.map(({ name, noteCount }) => [name, noteCount])).toEqual([
      ["R1", 0],
      ["Retro", 0],
    ]);
    expect((await world.call(world.john, "DELETE", url)).statusCode).toBe(204);
    expect((await world.call(world.john, "GET", url)).statusCode).toBe(404);
  });

  it("let people change different things of the same note", async () => {
    const board = await create();
    const hay = note("Hay");
    await change(world.jane, board, { notes: [hay] });
    await change(world.john, board, { notes: [{ id: hay.id, text: "More hay" }] });
    await change(world.jane, board, { notes: [{ id: hay.id, x: 300 }] });
    expect((await read(board)).notes).toEqual([
      {
        ...hay,
        text: "More hay",
        x: 300,
        author: { id: world.jane.id, name: "Jane Doe", image: null },
        task: null,
      },
    ]);
  });

  it("bring back what was removed, for a day", async () => {
    const board = await create("retro");
    const hay = note("Hay");
    const [section] = board.sections;
    const sectionId = section?.id ?? "";
    await change(world.jane, board, { notes: [hay] });
    await change(world.john, board, {
      notes: [{ id: hay.id, removed: true }],
      sections: [{ id: sectionId, removed: true }],
    });
    const without = await read(board);
    expect([without.notes.length, without.sections.length, without.noteCount]).toEqual([0, 2, 0]);
    await change(world.john, board, {
      notes: [{ id: hay.id, removed: false }],
      sections: [{ id: sectionId, removed: false }],
    });
    const back = await read(board);
    expect(back.notes[0]?.author?.name).toBe("Jane Doe");
    expect(back.sections).toHaveLength(3);

    const longAgo = new Date(Date.now() - 25 * 60 * 60 * 1000);
    await world.db.update(stickyNote).set({ removedAt: longAgo }).where(eq(stickyNote.id, hay.id));
    await change(world.john, board, {});
    await change(world.john, board, { notes: [{ id: hay.id, removed: false }] });
    expect((await read(board)).notes).toEqual([]);
  });

  it("are only for the people of the project, and don't touch each other", async () => {
    const board = await create();
    const other = await create();
    const hay = note("Hay");
    await change(world.jane, board, { notes: [hay] });
    await change(world.jane, other, { notes: [{ ...hay, text: "Stolen" }] });
    expect((await read(board)).notes[0]?.text).toBe("Hay");
    expect((await read(other)).notes).toEqual([]);

    await world.call(world.jane, "PUT", "/api/projects/DEV/access", { memberIds: [world.jane.id] });
    expect((await world.call(world.john, "GET", URL)).statusCode).toBe(404);
    expect((await change(world.john, board, { notes: [note("x")] })).statusCode).toBe(404);
    expect((await world.call(world.jane, "GET", `${URL}/boards/nope`)).statusCode).toBe(404);
  });

  it("have the colours their project picked", async () => {
    const board = await create();
    expect(board.colors).toEqual(DEFAULT_STICKY_COLORS);
    const colors = [{ id: "idea", color: "#ffffff", name: "Idea" }];
    await world.call(world.jane, "PUT", `${URL}/colors`, colors);
    expect((await read(board)).colors).toEqual(colors);
    for (const wrong of [[], [...colors, ...colors], [{ id: "x", color: "red", name: "" }]]) {
      const sent = await world.call(world.jane, "PUT", `${URL}/colors`, wrong);
      expect(sent.statusCode).toBe(400);
    }
  });
});

describe("a task from a note", () => {
  it("goes into the sprint and knows where it came from", async () => {
    const made = await world.call(world.jane, "POST", "/api/projects/DEV/sprints", { name: "Two" });
    const sprint = made.json<Sprint>();
    const board = await create("retro");
    const hay = note("Buy hay\nThe soft kind\nfor winter");
    const empty = note("  ");
    await change(world.john, board, { notes: [hay, empty] });

    const sent = await makeTasks(board, [hay.id, empty.id], sprint.id);
    const { notes } = sent.json<StickyBoard>();
    const linked = notes.find(({ id }) => id === hay.id);
    const still = notes.find(({ id }) => id === empty.id);
    expect(linked?.task).toMatchObject({ projectKey: "DEV", title: "Buy hay", completed: false });
    expect(still?.task).toBeNull();
    const tasks = async () =>
      (await world.call(world.jane, "GET", "/api/projects/DEV/tasks")).json<Task[]>();
    const [task] = await tasks();
    expect(task?.sprint?.name).toBe("Two");
    expect(task?.description).toContain("The soft kind");

    await makeTasks(board, [hay.id]);
    expect(await tasks()).toHaveLength(1);
    const from = await world.call(world.john, "GET", `/api/tasks/${task?.id ?? ""}/sticky`);
    expect(from.json<{ sticky: TaskSticky }>().sticky).toEqual({
      projectKey: "DEV",
      boardId: board.id,
      boardName: "Retro",
      noteId: hay.id,
    });

    await world.call(world.jane, "DELETE", `/api/projects/DEV/tasks/${String(task?.number)}`);
    expect((await read(board)).notes[0]?.task).toBeNull();
  });

  it("can't go into a sprint that isn't there", async () => {
    const board = await create();
    const hay = note("Hay");
    await change(world.jane, board, { notes: [hay] });
    expect((await makeTasks(board, [hay.id], crypto.randomUUID())).statusCode).toBe(400);
    const plain = await world.addTask("Plain");
    const from = await world.call(world.jane, "GET", `/api/tasks/${plain.id}/sticky`);
    expect(from.json()).toEqual({ sticky: null });
  });
});
