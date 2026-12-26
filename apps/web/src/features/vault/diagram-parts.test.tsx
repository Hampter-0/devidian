import type { CanvasNode } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote, type FakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "elementsFromPoint");
});

type Diagram = Extract<CanvasNode, { kind: "diagram" }>;

async function open(text: string, more: Partial<Diagram> = {}) {
  const node: Diagram = {
    id: "d",
    kind: "diagram",
    diagram: "flow",
    text,
    color: "default",
    parentId: null,
    x: 0,
    y: 0,
    ...more,
  };
  const note: FakeNote = { ...fakeNote("Plan"), canvas: { nodes: [node], edges: [] } };
  const api = installFakeApi({ notes: [note] });
  renderApp(`/vault?note=${note.id}&view=canvas`);
  const root = await screen.findByRole("group", { name: "Canvas of Plan" }, slow);
  await waitFor(() => {
    expect(root.querySelector("[data-part]")).not.toBeNull();
  }, slow);
  const part = (name: string) => {
    const found = root.querySelector<HTMLElement>(`[data-part="${name}"]`);
    if (!found) {
      throw new Error(`There is no ${name}`);
    }
    return found;
  };
  const press = (key: string, held: object = {}) => {
    fireEvent.keyDown(root, { key, ...held });
  };
  const code = (wanted: string) =>
    waitFor(
      () => {
        expect(note.canvas?.nodes[0]?.text).toBe(wanted);
      },
      { timeout: 4000 },
    );
  const saved = () => note.canvas?.nodes[0];
  return { api, root, part, press, code, saved };
}

// Where the pointer is; there is no layout in these tests.
function pointAt(element: Element) {
  Object.assign(document, { elementsFromPoint: () => [element] });
}

const bar = () => screen.getByRole("toolbar", { name: "Selected parts" });
const tools = () => screen.getByRole("toolbar", { name: "Add to the diagram" });

describe("the parts of a diagram on the canvas", () => {
  it("can be renamed and get other looks", async () => {
    const { part, code } = await open("Feed [color: red] > Clean");
    fireEvent.click(part("Feed"));
    const name = within(bar()).getByRole("textbox", { name: "Name" });
    fireEvent.change(name, { target: { value: "Eat" } });
    fireEvent.keyDown(name, { key: "Enter" });
    fireEvent.blur(name);
    await code("Eat [color: red] > Clean");
    fireEvent.click(within(bar()).getByRole("button", { name: "Shape" }));
    fireEvent.click(await screen.findByTitle("Diamond"));
    await code("Eat [color: red, shape: diamond] > Clean");
  });

  it("are added where you click, and next to each other", async () => {
    const { part, code, press } = await open("House {\n  Bed\n}");
    fireEvent.click(part("Bed"));
    press("r");
    pointAt(part("House"));
    const layer = screen.getByTestId("part-tool-layer");
    fireEvent.pointerMove(layer, { clientX: 5, clientY: 5 });
    fireEvent.pointerUp(layer, { button: 0 });
    await code("House {\n  Bed\n  Process [shape: rectangle]\n}");
    press("ArrowDown", { ctrlKey: true });
    await code(
      "House {\n  Bed\n  Process [shape: rectangle]\n  Process_1 [shape: rectangle]\n}\n\nProcess > Process_1",
    );
    expect(screen.queryByTestId("part-tool-layer")).toBeNull();
  });

  it("get a line between them, which can be changed too", async () => {
    const { root, part, code, press } = await open("Bed\nBowl");
    fireEvent.click(part("Bed"));
    fireEvent.click(within(tools()).getByRole("button", { name: "Arrow" }));
    const layer = screen.getByTestId("part-tool-layer");
    Object.assign(layer, { setPointerCapture: () => undefined });
    pointAt(part("Bed"));
    fireEvent.pointerDown(layer, { button: 0 });
    pointAt(part("Bowl"));
    fireEvent.pointerUp(layer, { button: 0 });
    await code("Bed\nBowl\n\nBed > Bowl");
    const line = await waitFor(() => {
      const [found] = root.querySelectorAll("[data-line]");
      expect(found).toBeDefined();
      return found;
    }, slow);
    if (!line) {
      throw new Error("There is no line");
    }
    fireEvent.click(line);
    const label = within(bar()).getByRole("textbox", { name: "Label of the line" });
    fireEvent.change(label, { target: { value: "walk" } });
    fireEvent.blur(label);
    await code("Bed\nBowl\n\nBed > Bowl: walk");
    fireEvent.click(within(bar()).getByRole("button", { name: "Dashed" }));
    await code("Bed\nBowl\n\nBed --> Bowl: walk");
    press("Delete");
    await code("Bed\nBowl");
  });

  it("are grouped, copied and deleted together", async () => {
    const { part, code, press } = await open("Bed\nBowl\nWheel");
    fireEvent.click(part("Bed"));
    fireEvent.click(part("Bowl"), { shiftKey: true });
    press("g", { ctrlKey: true });
    await code("Wheel\nGroup {\n  Bed\n  Bowl\n}");
    press("d", { ctrlKey: true });
    await code("Wheel\nGroup {\n  Bed\n  Bowl\n}\nGroup_1 {\n  Bed_1\n  Bowl_1\n}");
    press("Delete");
    await code("Wheel\nGroup {\n  Bed\n  Bowl\n}");
    press("z", { ctrlKey: true });
    await code("Wheel\nGroup {\n  Bed\n  Bowl\n}\nGroup_1 {\n  Bed_1\n  Bowl_1\n}");
  });

  it("keep the place they were dragged to when something changes next to them", async () => {
    const moved = { Bed: { x: 40, y: 0 }, Bowl: { x: 10, y: 0 } };
    const { part, code, press, saved } = await open("Bed\nBowl", { moved });
    fireEvent.click(part("Bowl"));
    press("Delete");
    await code("Bed");
    expect(saved()).toMatchObject({ moved: { Bed: { x: 40, y: 0 } } });
    expect(saved()).not.toHaveProperty("moved.Bowl");
  });

  it("are the steps, pools and lanes of a process", async () => {
    const { part, code } = await open("Kitchen {\n  Cook\n}", { diagram: "process" });
    fireEvent.click(part("Cook"));
    const lane = within(tools()).getByRole<HTMLButtonElement>("button", { name: "Add lane" });
    expect(lane.disabled).toBe(true);
    fireEvent.click(within(tools()).getByRole("button", { name: "Add pool" }));
    await code("Kitchen {\n  Cook\n}\nPool {\n}");
    fireEvent.click(within(tools()).getByRole("button", { name: "Add lane" }));
    await code("Kitchen {\n  Cook\n}\nPool {\n  Lane {\n  }\n}");
  });

  it("shows where the code says it", async () => {
    const { part } = await open("Bed\nBowl\nWheel");
    fireEvent.click(part("Wheel"));
    fireEvent.click(screen.getByText("Code editor"));
    const panel = await screen.findByRole("region", { name: /^Code of the/ });
    const marked = panel.querySelector("pre .bg-obsidian-500\\/25");
    expect(marked?.textContent).toBe("Wheel");
  });

  it("goes back to the canvas step by step with Escape", async () => {
    const { part, press } = await open("Bed\nBowl");
    fireEvent.click(part("Bed"));
    press("r");
    press("Escape");
    expect(screen.queryByTestId("part-tool-layer")).toBeNull();
    expect(bar()).toBeDefined();
    press("Escape");
    expect(screen.queryByRole("toolbar", { name: "Selected parts" })).toBeNull();
    expect(tools()).toBeDefined();
    press("Escape");
    expect(screen.queryByRole("toolbar", { name: "Add to the diagram" })).toBeNull();
    expect(screen.getByRole("toolbar", { name: "Draw" })).toBeDefined();
  });
});
