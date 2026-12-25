import type { Canvas, CanvasNode } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote, type FakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const base = { x: 0, y: 0, color: "blue" as const, parentId: null };
const api: CanvasNode = {
  ...base,
  id: "api",
  kind: "shape",
  shape: "rounded",
  icon: null,
  text: "Api",
  textSize: "medium",
  width: 160,
  height: 80,
};
const table: CanvasNode = {
  ...base,
  id: "table",
  x: 300,
  kind: "table",
  text: "hampters",
  columns: [
    { id: "c1", text: "id", type: "uuid", key: "primary" },
    { id: "c2", text: "cage_id", type: "uuid", key: "foreign" },
  ],
};
const drawing: Canvas = {
  nodes: [api, table],
  edges: [
    {
      id: "e1",
      source: "api",
      target: "table",
      sourceSide: "right",
      targetSide: "c2:left",
      text: "",
      color: "gray",
      line: "solid",
      route: "steps",
      start: "none",
      end: "arrow",
    },
  ],
};

function setUp(changes: Partial<FakeNote> = {}) {
  const note = { ...fakeNote("Plan", "Some text"), ...changes };
  return { note, api: installFakeApi({ notes: [note] }) };
}

const canvas = (name = "Plan") => screen.findByRole("group", { name: `Canvas of ${name}` }, slow);

async function openCanvas(note: FakeNote) {
  renderApp(`/vault?note=${note.id}&view=canvas`);
  return canvas();
}

const press = (element: HTMLElement, key: string, held: object = {}) => {
  fireEvent.keyDown(element, { key, ...held });
};
const texts = (note: FakeNote) => note.canvas?.nodes.map(({ text }) => text);

async function saved(note: FakeNote, expected: string[]) {
  await waitFor(
    () => {
      expect(texts(note)).toEqual(expected);
    },
    { timeout: 4000 },
  );
}

describe("the canvas of a note", () => {
  it("opens from the note, and what you draw is saved and can be undone", async () => {
    const { note } = setUp();
    const router = renderApp(`/vault?note=${note.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Canvas" }, slow));
    await canvas();
    expect(router.state.location.search).toMatchObject({ note: note.id, view: "canvas" });
    expect(screen.getByText(/Pick something from the bar on the left/)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Insert" }));
    fireEvent.click(await screen.findByRole("option", { name: "Shape" }));
    fireEvent.click(screen.getByRole("option", { name: "Diamond" }));
    const field = await screen.findByLabelText("Text of the shape");
    fireEvent.change(field, { target: { value: "Hungry?" } });
    fireEvent.blur(field);
    await saved(note, ["Hungry?"]);
    expect(note.canvas?.nodes[0]).toMatchObject({ kind: "shape", shape: "diamond" });

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await saved(note, []);
    fireEvent.click(screen.getByRole("button", { name: "Redo" }));
    fireEvent.click(screen.getByRole("button", { name: "Redo" }));
    await saved(note, ["Hungry?"]);
  });

  it("opens a note that only has a drawing on its canvas", async () => {
    const { note } = setUp({ content: "", canvas: drawing });
    renderApp(`/vault?note=${note.id}`);
    expect(within(await canvas()).getByText("hampters")).toBeDefined();
  });

  it("copies, pastes and deletes with the keyboard", async () => {
    const { note } = setUp({ canvas: drawing });
    const root = await openCanvas(note);
    press(root, "a", { ctrlKey: true });
    let copied = "";
    const clipboardData = {
      setData: (_type: string, text: string) => {
        copied = text;
      },
      getData: () => copied,
      files: [],
    };
    fireEvent.copy(root, { clipboardData });
    fireEvent.paste(root, { clipboardData });
    await saved(note, ["Api", "hampters", "Api", "hampters"]);
    expect(note.canvas?.edges).toHaveLength(2);
    press(root, "Delete");
    await saved(note, ["Api", "hampters"]);
    press(root, "z", { ctrlKey: true });
    await saved(note, ["Api", "hampters", "Api", "hampters"]);
    fireEvent.paste(root, {
      clipboardData: { getData: () => "Just some text", files: [] },
    });
    expect(await within(root).findByText("Just some text")).toBeDefined();
    expect(screen.getAllByText("hampters")).toHaveLength(2);
  });

  it("changes the columns of a table and drops lines to one that is gone", async () => {
    const { note } = setUp({ canvas: drawing });
    const root = await openCanvas(note);
    fireEvent.doubleClick(within(root).getByText("cage_id"));
    const dialog = within(await screen.findByRole("dialog", { name: "Edit table" }));
    fireEvent.change(dialog.getByLabelText("Name of column 1"), {
      target: { value: "hampter_id" },
    });
    fireEvent.click(dialog.getByRole("button", { name: "Remove column 2" }));
    fireEvent.click(dialog.getByRole("button", { name: "Add column" }));
    fireEvent.change(dialog.getByLabelText("Name of column 2"), { target: { value: "name" } });
    fireEvent.click(dialog.getByRole("button", { name: "Save table" }));
    await waitFor(
      () => {
        const [, changed] = note.canvas?.nodes ?? [];
        expect(changed).toMatchObject({
          columns: [
            { id: "c1", text: "hampter_id" },
            { text: "name", type: "text" },
          ],
        });
      },
      { timeout: 4000 },
    );
    expect(note.canvas?.edges).toEqual([]);
  });

  it("only shows it to a reader", async () => {
    const { note, api: state } = setUp({ canvas: drawing, level: "viewer" });
    const root = await openCanvas(note);
    expect(screen.queryByRole("toolbar", { name: "Draw" })).toBeNull();
    press(root, "Delete");
    fireEvent.doubleClick(within(root).getByText("cage_id"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(state.requests.some(({ url }) => url.endsWith("/canvas"))).toBe(false);
  });

  it("asks which one to keep when someone else drew something", async () => {
    const { note } = setUp({ canvas: drawing });
    const root = await openCanvas(note);
    note.canvasVersion = 7;
    note.canvas = { nodes: [api], edges: [] };
    press(root, "a", { ctrlKey: true });
    press(root, "Delete");
    expect(await screen.findByText(/Your canvas isn't saved/, undefined, slow)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Show the other canvas" }));
    await waitFor(() => {
      expect(screen.queryByText(/Your canvas isn't saved/)).toBeNull();
    });
    const other = within(await canvas());
    expect(other.getByText("Api")).toBeDefined();
    expect(other.queryByText("hampters")).toBeNull();
  });
});

describe("a new canvas", () => {
  it("opens to draw on and can be named there", async () => {
    const { api: state } = setUp();
    renderApp("/vault");
    const [button] = await screen.findAllByRole("button", { name: "New canvas" }, slow);
    fireEvent.click(button ?? document.body);
    await canvas("Untitled");
    const name = screen.getByRole("textbox", { name: "Note name" });
    fireEvent.change(name, { target: { value: "Architecture" } });
    fireEvent.blur(name);
    await canvas("Architecture");
    expect(state.notes.at(-1)?.title).toBe("Architecture");
  });
});

describe("a canvas in the text of a note", () => {
  it("shows where it is embedded", async () => {
    const plan = { ...fakeNote("Plan"), canvas: drawing };
    const story = fakeNote("Story", "Look:\n\n![[Plan#^canvas]]");
    installFakeApi({ notes: [plan, story] });
    renderApp(`/vault?note=${story.id}`);
    const embed = await screen.findByRole("region", { name: "Embed of Plan" }, slow);
    expect(within(embed).getByText(/› Canvas/)).toBeDefined();
    expect(await within(embed).findByText("hampters", undefined, slow)).toBeDefined();
    expect(within(embed).queryByRole("toolbar")).toBeNull();
  });
});
