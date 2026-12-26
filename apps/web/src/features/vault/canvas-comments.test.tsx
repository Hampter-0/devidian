import type { Canvas, NoteComment } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeComment, fakeNote, type FakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const canvas: Canvas = {
  nodes: [
    {
      id: "run",
      kind: "group",
      text: "Run",
      color: "default",
      parentId: null,
      x: 0,
      y: 0,
      width: 400,
      height: 300,
    },
  ],
  edges: [],
};

const spot = { x: 10, y: 10, item: { id: "run", x: 0, y: 0 } };

function setUp(comments: NoteComment[], level: FakeNote["level"] = "editor") {
  const note: FakeNote = { ...fakeNote("Cage", "Words"), canvas, level };
  const api = installFakeApi({ notes: [note], comments });
  return { api, note };
}

describe("comments on a canvas", () => {
  it("get a place, replies and an end", async () => {
    const { api, note } = setUp([]);
    renderApp(`/vault?note=${note.id}&view=canvas`);
    const tools = within(await screen.findByRole("toolbar", { name: "Draw" }, slow));
    fireEvent.click(tools.getByRole("button", { name: "Comment" }));
    fireEvent.click(screen.getByTestId("comment-layer"), { clientX: 30, clientY: 40 });
    const draft = within(await screen.findByRole("dialog", { name: "New comment" }));
    write(await draft.findByRole("textbox", { name: "Comment" }, slow), "Too small");
    fireEvent.click(draft.getByRole("button", { name: "Send comment" }));
    await waitFor(() => {
      expect(api.comments).toMatchObject([{ text: "Too small", replyToId: null }]);
    });
    expect(api.comments[0]?.spot).not.toBeNull();

    fireEvent.click(await screen.findByRole("button", { name: "Comment of Jane Doe" }));
    write(await screen.findByRole("textbox", { name: "Reply" }, slow), "Agreed");
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    await screen.findByText("Agreed");
    expect(api.comments[1]).toMatchObject({ text: "Agreed", replyToId: api.comments[0]?.id });

    fireEvent.keyDown(screen.getByRole("textbox", { name: "Reply" }), {
      code: "KeyR",
      altKey: true,
    });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Comment of Jane Doe" })).toBeNull();
    });
    fireEvent.click(screen.getByRole("button", { name: "All comments" }));
    fireEvent.click(screen.getByRole("button", { name: "Resolved" }));
    expect(screen.getByText("1 reply")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Go to the comment of Jane Doe" }));
    const [menu] = await screen.findAllByRole("button", { name: /^Actions for the comment/ });
    fireEvent.pointerDown(menu as Element, { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: /^Open again/ }));
    await waitFor(() => {
      expect(api.comments[0]?.resolved).toBe(false);
    });
  });

  it("opens the canvas for a link to one, and keeps them out of the text", async () => {
    const said = { ...fakeComment("On the wheel"), spot };
    const { note } = setUp([said, fakeComment("On the text")]);
    renderApp(`/vault?note=${note.id}&view=note#comment-${said.id}`);
    expect(await screen.findByRole("group", { name: "Canvas of Cage" }, slow)).toBeDefined();
    expect(await screen.findByRole("button", { name: "Comment of Jane Doe" })).toBeDefined();
    const text = document.querySelector("section[aria-label=Comments]");
    expect(text?.textContent).toContain("On the text");
    expect(text?.textContent).not.toContain("On the wheel");
  });

  it("lets a viewer read them only", async () => {
    const { api, note } = setUp([{ ...fakeComment("Look"), spot }], "viewer");
    renderApp(`/vault?note=${note.id}&view=canvas`);
    fireEvent.click(await screen.findByRole("button", { name: "Comment of Jane Doe" }, slow));
    expect(await screen.findByText("Look")).toBeDefined();
    fireEvent.keyDown(screen.getByText("Look"), { code: "KeyR", altKey: true });
    expect(api.comments[0]?.resolved).toBe(false);
    expect(screen.queryByRole("textbox", { name: "Reply" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a comment (C)" })).toBeNull();
  });
});

describe("the pins of comments", () => {
  it("hide together, and only then are gone", async () => {
    const { note } = setUp([{ ...fakeComment("Look"), spot }]);
    renderApp(`/vault?note=${note.id}&view=canvas`);
    const root = await screen.findByRole("group", { name: "Canvas of Cage" }, slow);
    await screen.findByRole("button", { name: "Comment of Jane Doe" });
    fireEvent.keyDown(root, { key: "c", code: "KeyC", altKey: true });
    expect(screen.queryByRole("button", { name: "Comment of Jane Doe" })).toBeNull();
    expect(await screen.findByText("Comments are hidden")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Show the comments" }));
    expect(screen.getByRole("button", { name: "Comment of Jane Doe" })).toBeDefined();
  });

  it("can be dragged, and show what they say under the pointer", async () => {
    const { api, note } = setUp([{ ...fakeComment("Look here"), spot }]);
    renderApp(`/vault?note=${note.id}&view=canvas`);
    const pin = await screen.findByRole("button", { name: "Comment of Jane Doe" }, slow);
    Object.assign(pin, { setPointerCapture: () => undefined });
    fireEvent.pointerOver(pin, { pointerType: "mouse" });
    expect((await screen.findByRole("tooltip")).textContent).toContain("Look here");
    fireEvent.pointerDown(pin, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(pin, { clientX: 60, clientY: 10 });
    fireEvent.pointerUp(pin, { clientX: 60, clientY: 10 });
    fireEvent.click(pin);
    await waitFor(() => {
      expect(api.comments[0]?.spot?.x).not.toBe(10);
    });
    expect(screen.queryByRole("dialog", { name: "Comment of Jane Doe" })).toBeNull();
  });
});

describe("a figure in a note", () => {
  it("shows alone, or says that it is not there", async () => {
    const { note } = setUp([]);
    const other = fakeNote("Plan", "![[Cage#^canvas/Run]]\n\n![[Cage#^canvas/Attic]]");
    installFakeApi({ notes: [note, other] });
    renderApp(`/vault?note=${other.id}`);
    expect(await screen.findByRole("group", { name: "Canvas of Cage" }, slow)).toBeDefined();
    expect(await screen.findByText("There is no figure called Attic in this note.")).toBeDefined();
  });
});
