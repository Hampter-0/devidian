import type { Canvas, CanvasNode } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote, type FakeNote } from "../../testing/fake-vault.js";

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const box = (id: string, x: number): CanvasNode => ({
  id,
  x,
  y: 0,
  kind: "shape",
  shape: "rounded",
  icon: null,
  color: "blue",
  parentId: null,
  text: id,
  textSize: "medium",
  width: 100,
  height: 80,
});

async function open(canvas: Canvas) {
  const note: FakeNote = { ...fakeNote("Plan"), canvas };
  installFakeApi({ notes: [note] });
  renderApp(`/vault?note=${note.id}&view=canvas`);
  const root = await screen.findByRole("group", { name: "Canvas of Plan" }, slow);
  const saved = (check: (canvas: Canvas) => void) =>
    waitFor(
      () => {
        check(note.canvas ?? { nodes: [], edges: [] });
      },
      { timeout: 4000 },
    );
  return { root, saved };
}

const both: Canvas = { nodes: [box("Cage", 0), box("Wheel", 300)], edges: [] };
const press = (element: HTMLElement, key: string, held: object = {}) => {
  fireEvent.keyDown(element, { key, ...held });
};

function drag(from: [number, number], to: [number, number], held: object = {}) {
  const layer = screen.getByTestId("tool-layer");
  const at = ([clientX, clientY]: [number, number]) => ({ clientX, clientY, button: 0, ...held });
  fireEvent.pointerDown(layer, at(from));
  fireEvent.pointerMove(layer, at(to));
  fireEvent.pointerUp(layer, at(to));
}

describe("drawing on a canvas", () => {
  it("draws a shape as big as you drag it, and types in it at once", async () => {
    const { root, saved } = await open({ nodes: [], edges: [] });
    press(root, "r");
    drag([100, 100], [300, 180]);
    const field = await screen.findByLabelText("Text of the shape");
    fireEvent.change(field, { target: { value: "Cage" } });
    press(field, "Escape");
    expect(document.activeElement).toBe(root);
    await saved(({ nodes }) => {
      expect(nodes).toMatchObject([
        { kind: "shape", text: "Cage", width: 200, height: 80, empty: true },
      ]);
    });
    expect(screen.queryByTestId("tool-layer")).toBeNull();
  });

  it("draws an arrow that isn't tied to anything, which goes as a whole", async () => {
    const { root, saved } = await open({ nodes: [], edges: [] });
    press(root, "a");
    drag([10, 10], [200, 90]);
    await saved(({ nodes, edges }) => {
      expect(nodes.map(({ kind }) => kind)).toEqual(["point", "point"]);
      expect(edges).toMatchObject([{ end: "arrow", targetSide: "any" }]);
    });
    press(root, "Delete");
    await saved(({ nodes, edges }) => {
      expect([...nodes, ...edges]).toEqual([]);
    });
  });

  it("keeps the pen until you put it down", async () => {
    const { root, saved } = await open({ nodes: [], edges: [] });
    press(root, "d");
    const pen = within(screen.getByRole("toolbar", { name: "Pen" }));
    fireEvent.click(pen.getByRole("button", { name: "Marker" }));
    drag([10, 10], [60, 40]);
    drag([10, 50], [60, 90]);
    await saved(({ nodes }) => {
      expect(nodes).toMatchObject([
        { kind: "sketch", brush: "marker", width: 50, height: 30 },
        { kind: "sketch" },
      ]);
    });
    press(root, "Escape");
    expect(screen.queryByTestId("tool-layer")).toBeNull();
  });

  it("leaves no text behind when nothing was typed", async () => {
    const { root, saved } = await open(both);
    press(root, "t");
    drag([50, 200], [50, 200]);
    fireEvent.blur(await screen.findByRole("textbox", { name: "Text" }));
    await waitFor(() => {
      expect(screen.queryByRole("textbox", { name: "Text" })).toBeNull();
    });
    await saved(({ nodes }) => {
      expect(nodes.map(({ text }) => text)).toEqual(["Cage", "Wheel"]);
    });
  });
});

describe("inserting", () => {
  it("finds things by name and works with the keyboard", async () => {
    const { root, saved } = await open({ nodes: [], edges: [] });
    press(root, "/");
    const field = screen.getByRole("textbox", { name: "Insert item" });
    fireEvent.change(field, { target: { value: "tablet" } });
    press(field, "Enter");
    await saved(({ nodes }) => {
      expect(nodes).toMatchObject([{ kind: "device", device: "tablet" }]);
    });
    press(root, "i");
    fireEvent.change(screen.getByRole("textbox", { name: "Insert item" }), {
      target: { value: "nothing like this" },
    });
    expect(screen.getByText("Nothing found")).toBeDefined();
    fireEvent.change(screen.getByRole("textbox", { name: "Insert item" }), {
      target: { value: "database" },
    });
    fireEvent.click(screen.getByRole("option", { name: "database" }));
    await saved(({ nodes }) => {
      expect(nodes[1]).toMatchObject({ kind: "icon", icon: "database" });
    });
  });
});

describe("changing what is selected", () => {
  it("changes the look of a shape from the bar", async () => {
    const { root, saved } = await open(both);
    press(root, "ArrowRight", { altKey: true });
    const bar = within(screen.getByRole("toolbar", { name: "Selection" }));
    fireEvent.click(bar.getByRole("button", { name: "Colour" }));
    fireEvent.click(await screen.findByRole("button", { name: "green" }));
    fireEvent.click(screen.getByRole("button", { name: "Bold" }));
    await saved(({ nodes }) => {
      expect(nodes[0]).toMatchObject({ color: "green", fill: "bold" });
      expect(nodes[1]).toMatchObject({ color: "blue" });
    });
    fireEvent.click(screen.getByRole("button", { name: "none" }));
    await saved(({ nodes }) => {
      expect(nodes[0]).toMatchObject({ empty: true });
    });
  });

  it("moves, resizes the text, changes the shape and walks on with keys", async () => {
    const { root, saved } = await open(both);
    press(root, "ArrowRight", { altKey: true });
    press(root, "ArrowDown");
    press(root, ">", { ctrlKey: true, shiftKey: true });
    press(root, "Tab");
    press(root, "ArrowRight", { altKey: true });
    press(root, "ArrowDown", { ctrlKey: true });
    await saved(({ nodes, edges }) => {
      expect(nodes[0]).toMatchObject({ y: 10, textSize: 16, shape: "circle" });
      expect(nodes).toHaveLength(3);
      expect(edges).toMatchObject([
        { source: "Wheel", sourceSide: "bottom", target: nodes[2]?.id, targetSide: "top" },
      ]);
    });
  });

  it("groups and takes apart, and puts a figure around things", async () => {
    const { root, saved } = await open(both);
    press(root, "a", { ctrlKey: true });
    press(root, "g", { ctrlKey: true });
    await saved(({ nodes }) => {
      expect(nodes[0]?.bundles).toHaveLength(1);
      expect(nodes[1]?.bundles).toEqual(nodes[0]?.bundles);
    });
    press(root, "g", { ctrlKey: true, shiftKey: true });
    press(root, "f", { shiftKey: true });
    await saved(({ nodes }) => {
      expect(nodes[0]).toMatchObject({ kind: "group", text: "Figure 1" });
      expect(nodes[1]).toMatchObject({ parentId: nodes[0]?.id });
      expect(nodes[1]?.bundles).toBeUndefined();
    });
  });

  it("does the same from the menu of a right-click", async () => {
    const { root, saved } = await open(both);
    fireEvent.contextMenu(within(root).getByText("Cage"));
    fireEvent.click(await screen.findByRole("menuitem", { name: /Duplicate/ }));
    await saved(({ nodes }) => {
      expect(nodes.map(({ text }) => text)).toEqual(["Cage", "Wheel", "Cage"]);
    });
  });

  it("hides the bars and shows them again", async () => {
    const { root } = await open(both);
    press(root, "\\", { ctrlKey: true });
    expect(screen.queryByRole("toolbar", { name: "Draw" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show the bars" }));
    expect(screen.getByRole("toolbar", { name: "Draw" })).toBeDefined();
  });

  it("gives something the looks of something else, and lines things up", async () => {
    const wheel: CanvasNode = { ...box("Wheel", 300), y: 50, color: "red" };
    const { root, saved } = await open({ nodes: [box("Cage", 0), wheel], edges: [] });
    const cage = await screen.findByText("Cage");
    fireEvent.click(cage);
    press(root, "c", { code: "KeyC", ctrlKey: true, altKey: true });
    press(root, "a", { ctrlKey: true });
    press(root, "v", { code: "KeyV", ctrlKey: true, altKey: true });
    await saved(({ nodes }) => {
      expect(nodes[1]).toMatchObject({ text: "Wheel", color: "blue", y: 50 });
    });
    fireEvent.contextMenu(cage);
    fireEvent.keyDown(await screen.findByRole("menuitem", { name: "Align" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: /^Align top/ }));
    await saved(({ nodes }) => {
      expect(nodes.map(({ y }) => y)).toEqual([0, 0]);
    });
  });

  it("switches between the note and the canvas with Alt and a number", async () => {
    await open(both);
    fireEvent.keyDown(window, { code: "Digit1", altKey: true });
    await waitFor(() => {
      expect(screen.queryByRole("group", { name: "Canvas of Plan" })).toBeNull();
    }, slow);
    fireEvent.keyDown(window, { code: "Digit3", altKey: true });
    expect(await screen.findByRole("group", { name: "Canvas of Plan" }, slow)).toBeDefined();
  });
});
