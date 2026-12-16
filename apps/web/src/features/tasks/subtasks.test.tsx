import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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
    fireEvent.click(panel.getByRole("button", { name: "Add subtask" }));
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
    const subtask = within(await screen.findByRole("complementary", { name: "DEV-2 details" }));
    expect(subtask.queryByRole("region", { name: "Subtasks" })).toBeNull();

    fireEvent.click(subtask.getByRole("button", { name: /DEV-1/ }));
    await waitFor(() => {
      expect(screen.getByRole("complementary", { name: "DEV-1 details" })).toBeDefined();
    });
  });
});
