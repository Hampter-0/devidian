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

const diagram: CanvasNode = {
  id: "d",
  kind: "diagram",
  diagram: "flow",
  text: "title Cage\nFeed > Clean",
  color: "default",
  parentId: null,
  x: 0,
  y: 0,
};

async function open(canvas: Canvas) {
  const note: FakeNote = { ...fakeNote("Plan"), canvas };
  installFakeApi({ notes: [note] });
  renderApp(`/vault?note=${note.id}&view=canvas`);
  const root = await screen.findByRole("group", { name: "Canvas of Plan" }, slow);
  const saved = (check: (nodes: CanvasNode[]) => void) =>
    waitFor(
      () => {
        check(note.canvas?.nodes ?? []);
      },
      { timeout: 4000 },
    );
  return { root, saved };
}

async function openCode() {
  fireEvent.doubleClick(await screen.findByText("Cage", { selector: "button" }, slow));
  return screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Code of the diagram" });
}

describe("diagrams from code", () => {
  it("draws what the code says and changes along with it", async () => {
    const { root, saved } = await open({ nodes: [diagram], edges: [] });
    expect(await within(root).findByText("Feed", {}, slow)).toBeDefined();
    const code = await openCode();
    fireEvent.change(code, { target: { value: "title Cage\nFeed > Clean > Play" } });
    expect(await within(root).findByText("Play", { selector: "span" }, slow)).toBeDefined();
    await saved(([node]) => {
      expect(node).toMatchObject({ text: "title Cage\nFeed > Clean > Play" });
    });
  });

  it("says what is wrong and on which line", async () => {
    await open({ nodes: [diagram], edges: [] });
    const code = await openCode();
    fireEvent.change(code, { target: { value: "title Cage\nFeed >" } });
    expect(await screen.findByText(/^Line 2:/)).toBeDefined();
  });

  it("writes what the bar changes in the code, and forgets old places", async () => {
    const moved = { Feed: { x: 40, y: 0 } };
    const { root, saved } = await open({ nodes: [{ ...diagram, moved }], edges: [] });
    fireEvent.keyDown(root, { key: "a", ctrlKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Colours" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bold" }));
    await saved(([node]) => {
      expect(node).toMatchObject({ moved });
      expect(node?.text).toContain("colorMode bold");
    });
    fireEvent.click(screen.getByRole("button", { name: "Reset layout" }));
    await saved(([node]) => {
      expect(node).not.toHaveProperty("moved");
    });
    const reset = screen.getByRole<HTMLButtonElement>("button", { name: "Reset layout" });
    expect(reset.disabled).toBe(true);
    const title = screen.getByRole("textbox", { name: "Title of the diagram" });
    fireEvent.change(title, { target: { value: "Cage" } });
    fireEvent.blur(title);
    fireEvent.click(screen.getByRole("button", { name: "Up" }));
    await saved(([node]) => {
      expect(node?.text).toContain("title Cage");
      expect(node?.text).toContain("direction up");
    });
  });

  it("shows logos by the names people use, and an icon for what it doesn't know", async () => {
    const text = "Data [icon: postgres]\nBox [icon: hampter]\nFruit [icon: apple]";
    const { root } = await open({ nodes: [{ ...diagram, text }], edges: [] });
    await within(root).findByText("Data", {}, slow);
    const logos = [...root.querySelectorAll("img")].map((logo) => logo.getAttribute("src"));
    expect(logos).toEqual(["/logos/postgresql.svg"]);
    expect(root.querySelector(".lucide-shapes")).not.toBeNull();
    expect(root.querySelector(".lucide-apple")).not.toBeNull();
  });

  it("starts from an example out of the insert menu", async () => {
    const { root, saved } = await open({ nodes: [], edges: [] });
    root.focus();
    fireEvent.keyDown(root, { key: "/" });
    const search = await screen.findByRole("textbox", { name: "Insert item" });
    fireEvent.change(search, { target: { value: "webshop" } });
    fireEvent.click(await screen.findByRole("option", { name: /Webshop/ }));
    expect(await screen.findByRole("textbox", { name: "Code of the diagram" })).toBeDefined();
    await saved(([node]) => {
      expect(node).toMatchObject({ kind: "diagram", diagram: "entities" });
    });
  });
});
