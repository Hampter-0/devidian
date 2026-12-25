import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeFolder, fakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const folder = fakeFolder("Cage");
  const food = fakeNote("Food", "Hay and seeds");
  const plan = fakeNote("Plan", "Buy [[Food]] and a [[Wheel]]", folder.id);
  const api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV")],
    folders: [folder],
    notes: [food, plan],
  });
  return { api, folder, food, plan };
}

const tree = () => within(screen.getByRole("region", { name: "Notes" }));
const text = () => screen.findByRole("textbox", { name: "Note" }, slow);
const title = () => screen.findByRole<HTMLInputElement>("textbox", { name: "Note name" }, slow);

function openMenu(name: string) {
  fireEvent.pointerDown(screen.getByRole("button", { name }), { button: 0, ctrlKey: false });
}

function rename(input: HTMLInputElement, value: string) {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

function linkTo(name: string) {
  const link = document.querySelector(`[data-note-link="${name}"]`);
  if (!link) {
    throw new Error(`No link to ${name}`);
  }
  return link;
}

describe("a vault", () => {
  it("shows folders and notes, and opens one", async () => {
    setUp();
    renderApp("/vault");
    const folder = await screen.findByRole("button", { name: "Cage" }, slow);
    expect(tree().queryByRole("button", { name: "Plan" })).toBeNull();
    fireEvent.click(folder);
    fireEvent.click(tree().getByRole("button", { name: "Plan" }));
    expect((await text()).textContent).toBe("Buy [[Food]] and a [[Wheel]]");
    expect(linkTo("Food").hasAttribute("data-missing")).toBe(false);
    expect(linkTo("Wheel").hasAttribute("data-missing")).toBe(true);
  });

  it("makes a note in a folder", async () => {
    const { api, folder } = setUp();
    renderApp("/projects/DEV/vault");
    await screen.findByRole("button", { name: "Cage" }, slow);
    openMenu("Actions for Cage");
    fireEvent.click(await screen.findByRole("menuitem", { name: "New note" }));
    const name = await title();
    expect(document.activeElement).toBe(name);
    rename(name, "Water");
    expect(await tree().findByRole("button", { name: "Water" })).toBeDefined();
    expect(api.notes.at(-1)).toMatchObject({ title: "Water", folderId: folder.id });
  });

  it("names a new folder at once", async () => {
    const { api } = setUp();
    renderApp("/vault");
    fireEvent.click(await screen.findByRole("button", { name: "New folder" }, slow));
    const input = await screen.findByRole("textbox", { name: "Folder name" });
    fireEvent.change(input, { target: { value: "Toys" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByRole("button", { name: "Toys" })).toBeDefined();
    expect(api.folders.at(-1)?.name).toBe("Toys");
  });

  it("moves a note by dragging it into a folder", async () => {
    const { food, folder } = setUp();
    renderApp("/vault");
    const row = await screen.findByRole("button", { name: "Food" }, slow);
    const dataTransfer = { setData: () => undefined };
    fireEvent.dragStart(row, { dataTransfer });
    const target = screen.getByRole("button", { name: "Cage" });
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });
    await waitFor(() => {
      expect(food.folderId).toBe(folder.id);
    });
  });

  it("finds notes by their text", async () => {
    setUp();
    renderApp("/vault");
    const input = await screen.findByRole("textbox", { name: "Search notes" }, slow);
    fireEvent.change(input, { target: { value: "seeds" } });
    const found = within(await screen.findByRole("list", { name: "Found notes" }));
    expect(found.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(found.getByText("Food"));
    expect((await title()).value).toBe("Food");
  });

  it("deletes a folder with what is in it", async () => {
    const { api, plan } = setUp();
    renderApp(`/vault?note=${plan.id}`);
    await text();
    openMenu("Actions for Cage");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Delete Cage?" }));
    expect(dialog.getByText(/also deletes the note in it/)).toBeDefined();
    fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No note open")).toBeDefined();
    await waitFor(() => {
      expect(api.notes.map((note) => note.title)).toEqual(["Food"]);
    });
  });
});

describe("a note", () => {
  it("saves while you write, and when you leave it", async () => {
    const { food, plan } = setUp();
    renderApp(`/vault?note=${food.id}`);
    write(await text(), " for the hampter");
    await waitFor(() => {
      expect(food.content).toBe("Hay and seeds for the hampter");
    }, slow);
    expect(await screen.findByText("Saved")).toBeDefined();
    write(await text(), "!");
    fireEvent.click(await screen.findByText("Plan"));
    await waitFor(async () => {
      expect((await title()).value).toBe("Plan");
    });
    expect(food.content).toBe("Hay and seeds for the hampter!");
    expect(plan.version).toBe(1);
  });

  it("suggests notes after [[", async () => {
    const { food } = setUp();
    renderApp(`/vault?note=${food.id}`);
    const box = await text();
    write(box, " see [[pl");
    fireEvent.mouseDown(await screen.findByRole("option", { name: "Plan" }));
    await waitFor(() => {
      expect(food.content).toBe("Hay and seeds see [[Plan]]");
    }, slow);
  });

  it("follows a link, and makes the note when it isn't there", async () => {
    const { api, plan, folder } = setUp();
    renderApp(`/vault?note=${plan.id}`);
    await text();
    fireEvent.click(await screen.findByRole("button", { name: "Food" }));
    await waitFor(async () => {
      expect((await title()).value).toBe("Food");
    }, slow);
    const back = within(screen.getByRole("region", { name: "Backlinks" }));
    fireEvent.click(back.getByText("Plan"));
    await waitFor(() => {
      linkTo("Wheel");
    }, slow);
    clickInText(linkTo("Wheel"));
    await waitFor(async () => {
      expect((await title()).value).toBe("Wheel");
    }, slow);
    expect(api.notes.at(-1)).toMatchObject({ title: "Wheel", folderId: folder.id });
  });

  it("keeps its name apart from the others and takes its links along", async () => {
    const { food, plan } = setUp();
    renderApp(`/vault?note=${food.id}`);
    rename(await title(), "plan");
    expect(await screen.findByText("There is already a note with this name")).toBeDefined();
    rename(await title(), "a [b]");
    expect(await screen.findByText(/A name can't have/)).toBeDefined();
    rename(await title(), "Snacks");
    expect(await tree().findByRole("button", { name: "Snacks" })).toBeDefined();
    expect(plan.content).toContain("[[Snacks]]");
  });

  it("shows its new text when it links to itself", async () => {
    const { food } = setUp();
    food.content = "I am [[Food]]";
    renderApp(`/vault?note=${food.id}`);
    rename(await title(), "Snacks");
    await waitFor(async () => {
      expect((await text()).textContent).toBe("I am [[Snacks]]");
    });
  });

  it("asks what to keep when someone else changed it", async () => {
    const { food } = setUp();
    renderApp(`/vault?note=${food.id}`);
    const box = await text();
    Object.assign(food, { content: "Only hay", version: 5 });
    write(box, " and water");
    expect(await screen.findByText(/changed somewhere else/, {}, slow)).toBeDefined();
    expect(food.content).toBe("Only hay");
    fireEvent.click(screen.getByRole("button", { name: "Keep mine" }));
    await waitFor(() => {
      expect(food.content).toBe("Hay and seeds and water");
    });

    Object.assign(food, { content: "Only hay", version: 9 });
    write(box, "!");
    fireEvent.click(await screen.findByRole("button", { name: "Show the other text" }, slow));
    await waitFor(async () => {
      expect((await text()).textContent).toBe("Only hay");
    });
  });
});

// The editor turns a press and release in the same place into a click of its own.
function clickInText(element: Element) {
  fireEvent.mouseDown(element, { button: 0 });
  fireEvent.mouseUp(element, { button: 0 });
}
