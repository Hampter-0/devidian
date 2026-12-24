import type { NoteProperty } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { todayIsoDate } from "../../lib/iso-date.js";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeFolder, fakeNote } from "../../testing/fake-vault.js";
import "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const size: NoteProperty = { type: "number", name: "Size", value: 12 };

function setUp() {
  const templates = fakeFolder("Templates");
  const days = fakeFolder("Days");
  const cage = fakeNote("Cage plan", "About {{title}}", templates.id);
  cage.properties = [size];
  const food = fakeNote("Food", "Hay");
  const past = fakeNote("2026-01-05", "", days.id);
  const api = installFakeApi({ folders: [templates, days], notes: [cage, food, past] });
  return { api, templates, days, cage, food, past };
}

function useTemplates({ api, templates }: ReturnType<typeof setUp>) {
  api.vaultInfo.settings = {
    templatesFolderId: templates.id,
    dailyFolderId: null,
    dailyTemplateId: null,
  };
}

async function openMenu(name: string) {
  const button = await screen.findByRole("button", { name }, slow);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
}

async function pick(menu: string, name: string) {
  fireEvent.keyDown(await screen.findByRole("menuitem", { name: menu }), { key: "ArrowRight" });
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

const title = () => screen.findByRole<HTMLInputElement>("textbox", { name: "Note name" }, slow);

describe("daily notes", () => {
  it("open today's note, and go to other days", async () => {
    const { api } = setUp();
    renderApp("/vault");
    fireEvent.click(await screen.findByRole("button", { name: "Today's note" }, slow));
    expect((await title()).value).toBe(todayIsoDate());
    const bar = within(screen.getByRole("navigation", { name: "Daily notes" }));
    expect(bar.getByRole("button", { name: "Next daily note" })).toHaveProperty("disabled", true);
    fireEvent.click(bar.getByRole("button", { name: "Previous daily note" }));
    await waitFor(async () => {
      expect((await title()).value).toBe("2026-01-05");
    }, slow);
    expect(screen.getByRole("button", { name: "Monday, 5 January 2026" })).toBeDefined();
    expect(api.notes).toHaveLength(4);
  });

  it("have no bar on other notes", async () => {
    const { food } = setUp();
    renderApp(`/vault?note=${food.id}`);
    await title();
    expect(screen.queryByRole("navigation", { name: "Daily notes" })).toBeNull();
  });

  it("go where the vault says", async () => {
    const { api, templates, days, cage } = setUp();
    renderApp("/vault");
    await openMenu("Vault actions");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Daily notes and templates" }));
    const dialog = within(await screen.findByRole("dialog"));
    const choose = (name: string, value: string) => {
      fireEvent.change(dialog.getByRole("combobox", { name }), { target: { value } });
    };
    choose("Templates folder", templates.id);
    choose("Folder for daily notes", days.id);
    choose("Template for daily notes", cage.id);
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(api.vaultInfo.settings).toEqual({
        templatesFolderId: templates.id,
        dailyFolderId: days.id,
        dailyTemplateId: cage.id,
      });
    }, slow);
  });
});

describe("templates", () => {
  it("make a note, once it has a name", async () => {
    const all = setUp();
    useTemplates(all);
    renderApp("/vault");
    await openMenu("Vault actions");
    await pick("New from template", "Cage plan");
    const dialog = within(await screen.findByRole("dialog", { name: "New note from Cage plan" }));
    const name = dialog.getByRole("textbox", { name: "Name" });
    fireEvent.change(name, { target: { value: "Food" } });
    fireEvent.click(dialog.getByRole("button", { name: "Create" }));
    expect(await dialog.findByText("There is already a note with this name")).toBeDefined();
    fireEvent.change(name, { target: { value: "Big cage" } });
    fireEvent.click(dialog.getByRole("button", { name: "Create" }));
    expect((await title()).value).toBe("Big cage");
    expect(all.api.notes.at(-1)).toMatchObject({
      content: "About Big cage",
      properties: [size],
      folderId: null,
    });
  });

  it("go into an open note", async () => {
    const all = setUp();
    useTemplates(all);
    renderApp(`/vault?note=${all.food.id}`);
    await title();
    await openMenu("Note actions");
    await pick("Insert template", "Cage plan");
    await waitFor(() => {
      const food = all.api.notes.find(({ id }) => id === all.food.id);
      expect(food?.content).toContain("About Food");
      expect(food?.content).toContain("Hay");
      expect(food?.properties).toEqual([size]);
    }, slow);
  });

  it("aren't in the menus without a folder for them", async () => {
    setUp();
    renderApp("/vault");
    await openMenu("Vault actions");
    await screen.findByRole("menuitem", { name: "Daily notes and templates" });
    expect(screen.queryByRole("menuitem", { name: "New from template" })).toBeNull();
  });
});
