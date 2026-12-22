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

const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn(), effectAllowed: "" };

function rowOf(title: string) {
  const row = screen.getByDisplayValue(title).closest("li");
  if (!row) {
    throw new Error(`No row for ${title}`);
  }
  return row;
}

function grip(row: HTMLElement) {
  const handle = row.querySelector<HTMLElement>("[draggable=true]");
  if (!handle) {
    throw new Error("No drag handle");
  }
  return handle;
}

function setUp() {
  const parent = fakeTask("DEV", 1, "Ship the board");
  const done = { ...fakeTask("DEV", 2, "Draw the columns", true), parentId: parent.id };
  return installFakeApi({ projects: [project], tasks: [parent, done] });
}

describe("subtasks", () => {
  it("keeps subtasks out of the list and counts them on their task", async () => {
    setUp();
    renderApp("/projects/DEV/list");

    await screen.findByDisplayValue("Ship the board", {}, slow);
    expect(screen.queryByDisplayValue("Draw the columns")).toBeNull();
    expect(screen.getByLabelText("1 of 1 subtasks done")).toBeDefined();
  });

  it("adds a subtask in the task panel", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list?task=1");

    const panel = within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
    fireEvent.click(panel.getByRole("button", { name: "New subtask" }));
    const input = panel.getByRole("textbox", { name: "New subtask name" });
    fireEvent.change(input, { target: { value: "Pick the colours" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(await panel.findByDisplayValue("Pick the colours")).toBeDefined();
    expect(api.tasks.find((task) => task.number === 3)?.parentId).toBe(api.tasks[0]?.id);
    expect(screen.getByLabelText("1 of 2 subtasks done")).toBeDefined();
  });

  it("shows subtasks under their task in the list and adds one there", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    expect(screen.getByDisplayValue("Draw the columns")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Add subtask" }));
    const input = screen.getByRole("textbox", { name: "New subtask name" });
    fireEvent.change(input, { target: { value: "Pick the colours" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(await screen.findByDisplayValue("Pick the colours")).toBeDefined();
    expect(api.tasks.find((task) => task.number === 3)?.parentId).toBe(api.tasks[0]?.id);

    fireEvent.click(screen.getByRole("button", { name: "Subtasks of DEV-1" }));
    expect(screen.queryByDisplayValue("Draw the columns")).toBeNull();
  });

  it("opens a subtask and leads back to its task", async () => {
    setUp();
    renderApp("/projects/DEV/list?task=1");

    const panel = within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
    fireEvent.click(panel.getByRole("button", { name: "Open DEV-2" }));
    const subtask = within(
      await screen.findByRole("complementary", { name: "DEV-2 details" }, slow),
    );
    expect(subtask.queryByRole("region", { name: "Subtasks" })).toBeNull();

    fireEvent.click(subtask.getByRole("button", { name: /DEV-1/ }));
    await waitFor(() => {
      expect(screen.getByRole("complementary", { name: "DEV-1 details" })).toBeDefined();
    });
  });

  it("makes a task a subtask by dropping it onto another task", async () => {
    const api = setUp();
    api.tasks.push(fakeTask("DEV", 3, "Add a logo"));
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Add a logo", {}, slow);

    fireEvent.dragStart(grip(rowOf("Add a logo")), { dataTransfer });
    dragOverAt(rowOf("Ship the board"), dataTransfer, "middle");
    fireEvent.drop(rowOf("Ship the board"), { dataTransfer });

    await waitFor(() => {
      expect(api.tasks[2]?.parentId).toBe(api.tasks[0]?.id);
    });
    expect(screen.getByLabelText("1 of 2 subtasks done")).toBeDefined();
  });

  it("makes a subtask a task of its own by dropping it between tasks", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    fireEvent.dragStart(grip(rowOf("Draw the columns")), { dataTransfer });
    dragOverAt(rowOf("Ship the board"), dataTransfer, "top");
    fireEvent.drop(rowOf("Ship the board"), { dataTransfer });

    await waitFor(() => {
      expect(api.tasks[1]?.parentId).toBeNull();
    });
    expect(screen.queryByRole("button", { name: "Subtasks of DEV-1" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add subtask" })).toBeNull();
  });

  it("moves a subtask above another one", async () => {
    const api = setUp();
    const parentId = api.tasks[0]?.id ?? null;
    api.tasks.push({ ...fakeTask("DEV", 3, "Pick the colours"), parentId });
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    fireEvent.dragStart(grip(rowOf("Pick the colours")), { dataTransfer });
    dragOverAt(rowOf("Draw the columns"), dataTransfer, "top");
    fireEvent.drop(rowOf("Draw the columns"), { dataTransfer });

    await waitFor(() => {
      const names = screen
        .getAllByLabelText("Subtask name")
        .map((input) => (input as HTMLInputElement).value);
      expect(names).toEqual(["Pick the colours", "Draw the columns"]);
    });
    expect(api.tasks[2]?.parentId).toBe(parentId);
  });

  // The middle of its own task counts as above or below it, never as onto it.
  it("takes a subtask out when it is dropped on the upper half of its own task", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    fireEvent.dragStart(grip(rowOf("Draw the columns")), { dataTransfer });
    dragOverAt(rowOf("Ship the board"), dataTransfer, "upperMiddle");
    fireEvent.drop(rowOf("Ship the board"), { dataTransfer });

    await waitFor(() => {
      expect(api.tasks[1]?.parentId).toBeNull();
    });
  });

  it("puts a task first under an open task when it is dropped right below it", async () => {
    const api = setUp();
    api.tasks.push(fakeTask("DEV", 3, "Add a logo"));
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    fireEvent.dragStart(grip(rowOf("Add a logo")), { dataTransfer });
    dragOverAt(rowOf("Ship the board"), dataTransfer, "bottom");
    fireEvent.drop(rowOf("Ship the board"), { dataTransfer });

    await waitFor(() => {
      const names = screen
        .getAllByLabelText("Subtask name")
        .map((input) => (input as HTMLInputElement).value);
      expect(names).toEqual(["Add a logo", "Draw the columns"]);
    });
    expect(api.tasks[2]?.parentId).toBe(api.tasks[0]?.id);
  });

  it("puts a task last under an open task when it is dropped on Add subtask", async () => {
    const api = setUp();
    api.tasks.push(fakeTask("DEV", 3, "Add a logo"));
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    fireEvent.dragStart(grip(rowOf("Add a logo")), { dataTransfer });
    const addLine = screen.getByRole("button", { name: "Add subtask" });
    fireEvent.dragOver(addLine, { dataTransfer });
    fireEvent.drop(addLine, { dataTransfer });

    await waitFor(() => {
      expect(api.tasks[2]?.parentId).toBe(api.tasks[0]?.id);
    });
    const names = screen
      .getAllByLabelText("Subtask name")
      .map((input) => (input as HTMLInputElement).value);
    expect(names).toEqual(["Draw the columns", "Add a logo"]);
  });

  it("takes a subtask out to the end of a section when it is dropped on Add task", async () => {
    const api = setUp();
    const section = fakeSection("DEV", "Doing", 1);
    api.sections.push(section);
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Subtasks of DEV-1" }, slow));
    fireEvent.dragStart(grip(rowOf("Draw the columns")), { dataTransfer });
    const list = within(screen.getByRole("list", { name: "Doing tasks" }));
    const addLine = list.getByRole("button", { name: "Add task" });
    fireEvent.dragOver(addLine, { dataTransfer });
    fireEvent.drop(addLine, { dataTransfer });

    await waitFor(() => {
      expect(api.tasks[1]).toMatchObject({ parentId: null, sectionId: section.id });
    });
  });
});
