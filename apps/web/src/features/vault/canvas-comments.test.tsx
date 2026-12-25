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
    fireEvent.click(await screen.findByRole("button", { name: "Add a comment (C)" }, slow));
    fireEvent.click(screen.getByTestId("comment-layer"), { clientX: 30, clientY: 40 });
    const draft = within(await screen.findByRole("dialog", { name: "New comment" }));
    write(await draft.findByRole("textbox", { name: "Add a comment" }, slow), "Too small");
    fireEvent.click(draft.getByRole("button", { name: "Comment" }));
    await waitFor(() => {
      expect(api.comments).toMatchObject([{ text: "Too small", replyToId: null }]);
    });
    expect(api.comments[0]?.spot).not.toBeNull();

    fireEvent.click(await screen.findByRole("button", { name: "Comment of Jane Doe" }));
    write(await screen.findByRole("textbox", { name: "Reply" }, slow), "Agreed");
    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    await screen.findByText("Agreed");
    expect(api.comments[1]).toMatchObject({ text: "Agreed", replyToId: api.comments[0]?.id });

    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Comment of Jane Doe" })).toBeNull();
    });
    fireEvent.click(screen.getByRole("button", { name: "All comments" }));
    fireEvent.click(screen.getByRole("button", { name: "Resolved" }));
    expect(screen.getByText("1 reply")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Go to the comment of Jane Doe" }));
    fireEvent.click(await screen.findByRole("button", { name: "Open again" }));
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
    const { note } = setUp([{ ...fakeComment("Look"), spot }], "viewer");
    renderApp(`/vault?note=${note.id}&view=canvas`);
    fireEvent.click(await screen.findByRole("button", { name: "Comment of Jane Doe" }, slow));
    expect(await screen.findByText("Look")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Resolve" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Reply" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a comment (C)" })).toBeNull();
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
