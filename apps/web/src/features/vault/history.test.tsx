import type { OpenNoteVersion } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote, type FakeNote } from "../../testing/fake-vault.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function version(content: string, name: string, savedAt: string): OpenNoteVersion {
  const author = { id: crypto.randomUUID(), name, image: null };
  return { id: crypto.randomUUID(), content, canvas: null, author, savedAt };
}

function setUp(changes: Partial<FakeNote> = {}) {
  const note = { ...fakeNote("Food", "Hay, water and seeds"), ...changes };
  const versions = [
    version("Hay and water", "Jane Doe", "2026-12-24T10:00:00.000Z"),
    version("Hay", "John Doe", "2026-12-23T10:00:00.000Z"),
  ];
  const api = installFakeApi({ notes: [note], versions });
  renderApp(`/vault?note=${note.id}`);
  return { api, note };
}

async function openMenu() {
  const button = await screen.findByRole("button", { name: "Note actions" }, slow);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  await screen.findByRole("menuitem", { name: "Copy link" });
}

async function openHistory() {
  await openMenu();
  fireEvent.click(screen.getByRole("menuitem", { name: "History" }));
  return within(await screen.findByRole("dialog", { name: "History of Food" }));
}

describe("the history of a note", () => {
  it("shows older versions and puts one back", async () => {
    const { note } = setUp();
    const dialog = await openHistory();
    const shown = within(await dialog.findByRole("region", { name: "This version" }));
    expect(await shown.findByText("Hay and water")).toBeDefined();
    fireEvent.click(dialog.getByRole("button", { name: /John Doe/ }));
    expect(await shown.findByText("Hay")).toBeDefined();
    fireEvent.click(dialog.getByRole("button", { name: "Restore this version" }));
    expect(await screen.findByText("Version restored")).toBeDefined();
    expect(note.content).toBe("Hay");
    await waitFor(async () => {
      expect((await screen.findByRole("textbox", { name: "Note" })).textContent).toBe("Hay");
    });
  });

  it("explains when there are none yet", async () => {
    const { api } = setUp();
    api.versions = [];
    const dialog = await openHistory();
    expect(await dialog.findByText(/There are no older versions yet/)).toBeDefined();
    expect(
      dialog.getByRole<HTMLButtonElement>("button", { name: "Restore this version" }).disabled,
    ).toBe(true);
  });

  it("isn't there for a reader", async () => {
    setUp({ level: "commenter" });
    await openMenu();
    expect(screen.queryByRole("menuitem", { name: "History" })).toBeNull();
  });
});
