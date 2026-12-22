import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { dragOverAt } from "../../testing/drag.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeSection } from "../../testing/fake-sections.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const todo = fakeSection("DEV", "To do", 1);
  const done = fakeSection("DEV", "Done", 2);
  const tasks = [
    { ...fakeTask("DEV", 1, "Write the setup guide"), sectionId: todo.id },
    { ...fakeTask("DEV", 2, "Add a logo"), sectionId: todo.id },
    { ...fakeTask("DEV", 3, "Ship v0.2"), sectionId: done.id },
  ];
  const api = installFakeApi({ projects: [project], tasks, sections: [todo, done] });
  return { api, todo, done };
}

async function column(name: string) {
  return within(await screen.findByRole("list", { name: `${name} tasks` }, slow));
}

async function openMenu(section: string) {
  const button = await screen.findByRole(
    "button",
    { name: `Actions for section ${section}` },
    slow,
  );
  fireEvent.keyDown(button, { key: "Enter" });
}

const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };

describe("board", () => {
  it("shows a column per section with its tasks as cards", async () => {
    setUp();
    renderApp("/projects/DEV/board");

    const todo = await column("To do");
    expect(todo.getAllByRole("listitem").map((card) => card.textContent)).toEqual([
      expect.stringContaining("Write the setup guide"),
      expect.stringContaining("Add a logo"),
    ]);
    expect((await column("Done")).getByText("Ship v0.2")).toBeDefined();
    expect(screen.queryByRole("list", { name: "No section tasks" })).toBeNull();
  });

  it("adds a task at the bottom of a column", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/board");

    const section = within(await screen.findByRole("region", { name: "Done" }, slow));
    fireEvent.click(section.getByRole("button", { name: "Add task" }));
    const input = section.getByLabelText("New task name");
    fireEvent.change(input, { target: { value: "Pick a font" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(await (await column("Done")).findByText("Pick a font")).toBeDefined();
    expect(api.tasks.at(-1)?.sectionId).toBe(done.id);
  });

  it("opens a card in the details panel", async () => {
    setUp();
    const router = renderApp("/projects/DEV/board");

    fireEvent.click(await screen.findByRole("button", { name: "Open DEV-2" }, slow));
    expect(await screen.findByRole("complementary", { name: "DEV-2 details" }, slow)).toBeDefined();
    expect(router.state.location.search).toEqual({ task: 2 });
  });

  it("drags a card into another column", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/board");

    const card = (await column("To do")).getAllByRole("listitem")[0];
    const target = (await column("Done")).getAllByRole("listitem")[0];
    if (!card || !target) {
      throw new Error("Cards not found");
    }
    fireEvent.dragStart(card, { dataTransfer });
    dragOverAt(target, dataTransfer, "top");
    fireEvent.drop(target, { dataTransfer });

    expect(await (await column("Done")).findByText("Write the setup guide")).toBeDefined();
    await waitFor(() => {
      expect(api.tasks[0]?.sectionId).toBe(done.id);
    });
  });

  it("shows a reordered card in the same place after switching back to the list", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findAllByLabelText("Task name", {}, slow);
    fireEvent.click(screen.getByRole("link", { name: "Board" }));
    await screen.findByRole("button", { name: "Open DEV-1" }, slow);

    const [first, second] = (await column("To do")).getAllByRole("listitem");
    if (!first || !second) {
      throw new Error("Cards not found");
    }
    fireEvent.dragStart(second, { dataTransfer });
    dragOverAt(first, dataTransfer, "top");
    fireEvent.drop(first, { dataTransfer });
    await waitFor(async () => {
      const titles = (await column("To do")).getAllByRole("button", { name: /^Open/ });
      expect(titles.map((title) => title.textContent)).toEqual([
        "Add a logo",
        "Write the setup guide",
      ]);
    });

    fireEvent.click(screen.getByRole("link", { name: "List" }));
    await screen.findAllByLabelText("Task name", {}, slow);
    const list = await column("To do");
    await waitFor(() => {
      const names = list.getAllByLabelText<HTMLInputElement>("Task name");
      expect(names.map((name) => name.value)).toEqual(["Add a logo", "Write the setup guide"]);
    });
  });

  it("adds a section as a new column", async () => {
    const { api } = setUp();
    renderApp("/projects/DEV/board");

    fireEvent.click(await screen.findByRole("button", { name: "Add section" }, slow));
    expect(await screen.findByDisplayValue("Untitled section")).toBeDefined();
    await waitFor(() => {
      expect(api.sections).toHaveLength(3);
    });
  });

  it("folds a column to its name and keeps it folded", async () => {
    setUp();
    renderApp("/projects/DEV/board");
    fireEvent.click(await screen.findByRole("button", { name: "Collapse To do" }, slow));
    expect(screen.queryByText("Write the setup guide")).toBeNull();
    cleanup();

    renderApp("/projects/DEV/board");
    fireEvent.click(await screen.findByRole("button", { name: "Expand To do" }, slow));
    expect(screen.getByText("Write the setup guide")).toBeDefined();
  });

  it("drops a card on a folded column", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/board");
    fireEvent.click(await screen.findByRole("button", { name: "Collapse Done" }, slow));
    const card = (await column("To do")).getAllByRole("listitem")[0];
    if (!card) {
      throw new Error("Card not found");
    }
    fireEvent.dragStart(card, { dataTransfer });
    const target = screen.getByRole("region", { name: "Done" });
    fireEvent.dragOver(target, { dataTransfer });
    fireEvent.drop(target, { dataTransfer });
    await waitFor(() => {
      expect(api.tasks[0]?.sectionId).toBe(done.id);
    });
  });

  it("adds a section between two others and renames it from the menu", async () => {
    const { api } = setUp();
    renderApp("/projects/DEV/board");
    await openMenu("To do");
    fireEvent.click(screen.getByRole("menuitem", { name: "Add section" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Add section to the right" }));
    await screen.findByDisplayValue("Untitled section");
    expect(api.sections.at(-1)?.position).toBe(1.5);

    await openMenu("Done");
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename section" }));
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByDisplayValue("Done"));
    });
  });

  it("hides empty sections and shows them again from the options", async () => {
    const { api } = setUp();
    api.sections.push(fakeSection("DEV", "Later", 3));
    renderApp("/projects/DEV/board");
    await openMenu("To do");
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide empty sections" }));
    await waitFor(() => {
      expect(screen.queryByDisplayValue("Later")).toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    fireEvent.click(await screen.findByRole("button", { name: "Hide empty sections" }));
    expect(screen.getByDisplayValue("Later")).toBeDefined();
  });

  it("copies a section with its tasks", async () => {
    const { api } = setUp();
    renderApp("/projects/DEV/board");
    await openMenu("To do");
    fireEvent.click(screen.getByRole("menuitem", { name: "Duplicate section" }));
    const copy = await screen.findByRole("list", { name: "Duplicate of To do tasks" }, slow);
    await waitFor(() => {
      const titles = within(copy).getAllByRole("button", { name: /^Open/ });
      expect(titles.map((title) => title.textContent)).toEqual([
        "Write the setup guide",
        "Add a logo",
      ]);
    });
    expect(api.tasks).toHaveLength(5);
  });
});
