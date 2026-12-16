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
  vi.unstubAllGlobals();
});

function setUp() {
  const todo = fakeSection("DEV", "To do", 1);
  const done = fakeSection("DEV", "Done", 2);
  const tasks = [
    { ...fakeTask("DEV", 1, "Loose idea"), position: 1 },
    { ...fakeTask("DEV", 2, "Write the setup guide"), sectionId: todo.id, position: 2 },
    { ...fakeTask("DEV", 3, "Add a logo"), sectionId: todo.id, position: 3 },
  ];
  const api = installFakeApi({ projects: [project], tasks, sections: [todo, done] });
  return { api, todo, done };
}

async function list(name: string) {
  return within(await screen.findByRole("list", { name }, slow));
}

function present<T>(element: T | null | undefined): T {
  if (!element) {
    throw new Error("Element not found");
  }
  return element;
}

const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };

describe("sections", () => {
  it("groups tasks under their section and collapses a section", async () => {
    setUp();
    renderApp("/projects/DEV/list");

    expect((await list("Tasks")).getByDisplayValue("Loose idea")).toBeDefined();
    expect((await list("To do tasks")).getByDisplayValue("Add a logo")).toBeDefined();
    const done = await list("Done tasks");
    expect(done.queryAllByLabelText("Task name")).toHaveLength(0);
    fireEvent.click(done.getByRole("button", { name: "Add task" }));
    expect(done.getByLabelText("New task name")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Collapse To do" }));
    expect(screen.queryByRole("list", { name: "To do tasks" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Expand To do" }));
    expect(await screen.findByRole("list", { name: "To do tasks" })).toBeDefined();
  });

  it("adds, renames and deletes a section, keeping its tasks", async () => {
    const { api } = setUp();
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Add section" }, slow));
    const name = await screen.findByDisplayValue("Untitled section");
    fireEvent.change(name, { target: { value: "Later" } });
    fireEvent.blur(name);
    await waitFor(() => {
      expect(api.sections.map((section) => section.name)).toEqual(["To do", "Done", "Later"]);
    });

    fireEvent.pointerDown(screen.getByRole("button", { name: "Actions for section To do" }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete section" }));
    expect(await (await list("Tasks")).findByDisplayValue("Add a logo")).toBeDefined();
    expect(api.tasks.every((task) => task.sectionId === null)).toBe(true);
  });

  it("adds a task straight into a section", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Add task to Done" }, slow));
    const input = (await list("Done tasks")).getByLabelText("New task name");
    fireEvent.change(input, { target: { value: "Ship v0.3" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(await (await list("Done tasks")).findByDisplayValue("Ship v0.3")).toBeDefined();
    expect(api.tasks.at(-1)?.sectionId).toBe(done.id);
  });

  it("moves a task to another section from the menu", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/list");

    fireEvent.contextMenu((await list("Tasks")).getByRole("listitem"));
    const move = await screen.findByRole("menuitem", { name: "Move to section" });
    fireEvent.keyDown(move, { key: "ArrowRight" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Done" }));

    expect(await (await list("Done tasks")).findByDisplayValue("Loose idea")).toBeDefined();
    expect(api.tasks[0]?.sectionId).toBe(done.id);
  });

  it("moves a task to another section from its details panel", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/list?task=1");

    const panel = within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
    fireEvent.pointerDown(panel.getByRole("button", { name: "No section" }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Done" }));

    expect(await panel.findByRole("button", { name: "Done" })).toBeDefined();
    expect(api.tasks[0]?.sectionId).toBe(done.id);
  });

  it("drags a task above another one in a different section", async () => {
    const { api, todo } = setUp();
    renderApp("/projects/DEV/list");

    const row = (await list("Tasks")).getByRole("listitem");
    const grip = present(row.querySelector("[draggable=true]"));
    const target = present((await list("To do tasks")).getAllByRole("listitem")[0]);
    fireEvent.dragStart(grip, { dataTransfer });
    dragOverAt(target, dataTransfer, "top");
    fireEvent.drop(target, { dataTransfer });

    const moved = await (await list("To do tasks")).findByDisplayValue("Loose idea");
    expect(moved).toBeDefined();
    await waitFor(() => {
      expect(api.tasks[0]).toMatchObject({ sectionId: todo.id, position: 1 });
    });
  });
});
