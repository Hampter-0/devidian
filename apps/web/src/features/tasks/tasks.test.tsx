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

async function quickFilter(name: string) {
  fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
  fireEvent.click(await screen.findByRole("button", { name }));
}

async function taskList() {
  return screen.findByRole("list", { name: "Tasks" }, slow);
}

describe("project task list", () => {
  it("adds a new line with the button and the next one after Enter", async () => {
    const api = installFakeApi({ projects: [project] });
    renderApp("/projects/DEV/list");

    expect(await screen.findByText("No tasks yet.", {}, slow)).toBeDefined();
    expect(screen.queryByLabelText("New task name")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Add task" }, slow));
    expect(screen.queryByText("No tasks yet.")).toBeNull();
    const input = screen.getByLabelText("New task name");
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: "Write the setup guide" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByText("DEV-1")).toBeDefined();
    fireEvent.change(input, { target: { value: "Add a logo" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(await screen.findByText("DEV-2")).toBeDefined();
    expect(api.tasks.map((task) => task.title)).toEqual(["Write the setup guide", "Add a logo"]);
    expect((input as HTMLInputElement).value).toBe("");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByLabelText("New task name")).toBeNull();
  });

  it("keeps a completed task in view until you reload", async () => {
    const api = installFakeApi({
      projects: [project],
      tasks: [fakeTask("DEV", 1, "Ship it")],
    });
    renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Mark DEV-1 complete" }, slow));

    expect(await screen.findByRole("button", { name: "Mark DEV-1 incomplete" })).toBeDefined();
    expect(api.tasks[0]?.completed).toBe(true);
  });

  it("shows all tasks by default and filters with the quick filters", async () => {
    installFakeApi({
      projects: [project],
      tasks: [fakeTask("DEV", 1, "Open task"), fakeTask("DEV", 2, "Finished task", true)],
    });
    const router = renderApp("/projects/DEV/list");

    const list = await taskList();
    expect(within(list).getByDisplayValue("Open task")).toBeDefined();
    expect(within(list).getByDisplayValue("Finished task")).toBeDefined();

    await quickFilter("Incomplete tasks");
    expect(await screen.findByDisplayValue("Open task")).toBeDefined();
    await waitFor(() => {
      expect(screen.queryByDisplayValue("Finished task")).toBeNull();
    });

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    await quickFilter("Completed tasks");
    expect(await screen.findByDisplayValue("Finished task")).toBeDefined();
    expect(screen.queryByDisplayValue("Open task")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add task" })).toBeNull();
    expect(router.state.location.search).toEqual({ show: "completed" });
  });

  it("renames a task inline and deletes it from the menu", async () => {
    const api = installFakeApi({
      projects: [project],
      tasks: [fakeTask("DEV", 1, "Typo in nmae")],
    });
    renderApp("/projects/DEV/list");

    const title = await screen.findByDisplayValue("Typo in nmae", {}, slow);
    fireEvent.change(title, { target: { value: "Fix the name" } });
    fireEvent.blur(title);
    await waitFor(() => {
      expect(api.tasks[0]?.title).toBe("Fix the name");
    });

    fireEvent.contextMenu(screen.getByRole("listitem"));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete task" }));

    await waitFor(() => {
      expect(screen.queryByDisplayValue("Fix the name")).toBeNull();
    });
    expect(api.tasks).toHaveLength(0);
  });
});
