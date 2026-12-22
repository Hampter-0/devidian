import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { PERSONAL_KEY } from "../../testing/fake-my-tasks.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const me = { id: testUser.id, name: testUser.name, image: null };
const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  return installFakeApi({
    projects: [project],
    tasks: [
      { ...fakeTask("DEV", 1, "Pick a font"), priority: "low" },
      { ...fakeTask("DEV", 2, "Add a logo"), priority: "high", assignees: [me] },
      { ...fakeTask("DEV", 3, "Write the setup guide"), priority: "high" },
    ],
  });
}

function shownTitles() {
  return screen
    .getAllByRole("textbox", { name: /^Task name/ })
    .map((input) => (input as HTMLInputElement).value);
}

async function choose(button: RegExp, item: string) {
  fireEvent.pointerDown(screen.getByRole("button", { name: button }), {
    button: 0,
    ctrlKey: false,
  });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

describe("view settings", () => {
  it("sorts alphabetically, then back to the dragged order", async () => {
    setUp();
    const router = renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    await choose(/^Sort/, "Alphabetical");
    await waitFor(() => {
      expect(shownTitles()).toEqual(["Add a logo", "Pick a font", "Write the setup guide"]);
    });
    expect(router.state.location.search).toEqual({ sort: "name" });

    await choose(/^Sorted/, "None");
    await waitFor(() => {
      expect(shownTitles()).toEqual(["Pick a font", "Add a logo", "Write the setup guide"]);
    });
  });

  it("groups by priority under headings of their own", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    await choose(/^Group/, "Priority");
    const high = await screen.findByRole("list", { name: "High tasks" });
    expect(within(high).getByDisplayValue("Add a logo")).toBeDefined();
    expect(within(high).getByDisplayValue("Write the setup guide")).toBeDefined();
    expect(screen.getByRole("list", { name: "Low tasks" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Add section" })).toBeNull();
  });

  it("filters on just your tasks and on what you search for", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Search tasks" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Search tasks" }), {
      target: { value: "setup" },
    });
    await waitFor(() => {
      expect(shownTitles()).toEqual(["Write the setup guide"]);
    });
    fireEvent.click(screen.getByRole("button", { name: "Close search" }));

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.click(await screen.findByRole("button", { name: "Just my tasks" }));
    await waitFor(() => {
      expect(shownTitles()).toEqual(["Add a logo"]);
    });
    expect(screen.getByRole("button", { name: /Filters: 1/ })).toBeDefined();
  });

  it("closes the filter panel and its menu with one click outside", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.pointerDown(await screen.findByRole("button", { name: "Add filter" }), {
      button: 0,
      ctrlKey: false,
    });
    await screen.findByRole("menuitem", { name: "Labels" });

    fireEvent.pointerDown(document.body);
    await waitFor(() => {
      expect(screen.queryByRole("menuitem", { name: "Labels" })).toBeNull();
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull();
    });
  });

  it("hides a column and remembers it", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);
    expect(screen.getAllByRole("button", { name: /^Priority for/ }).length).toBe(3);

    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    fireEvent.click(await screen.findByRole("button", { name: "Priority" }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /^Priority for/ })).toBeNull();
    });
    expect(localStorage.getItem("devidian:list-options:DEV")).toContain("priority");
  });

  it("moves a task of your own into a project from My tasks", async () => {
    const api = installFakeApi({
      projects: [project],
      tasks: [fakeTask(PERSONAL_KEY, 1, "Water the plants")],
    });
    renderApp("/my-tasks");

    fireEvent.click(
      await screen.findByRole("button", { name: "Projects of Water the plants" }, slow),
    );
    fireEvent.change(await screen.findByRole("textbox", { name: "Add to a project" }), {
      target: { value: "dev" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Devidian/ }));

    await waitFor(() => {
      expect(api.tasks[0]).toMatchObject({ projectKey: "DEV", number: 1 });
    });
    // The cell stays open to add more projects.
    expect(await screen.findByRole("button", { name: "Remove from Devidian" })).toBeDefined();
  });

  it("filters on the task type and start date and sorts on likes", async () => {
    const tasks = [fakeTask("DEV", 1, "Launch"), fakeTask("DEV", 2, "Budget")];
    Object.assign(tasks[0] ?? {}, { type: "milestone", likes: ["someone"] });
    installFakeApi({ projects: [project], tasks });
    renderApp("/projects/DEV/list?types=%5B%22milestone%22%5D&start=none");
    expect(await screen.findByDisplayValue("Launch", {}, slow)).toBeDefined();
    expect(screen.queryByDisplayValue("Budget")).toBeNull();
    cleanup();

    renderApp("/projects/DEV/list?sort=likes&desc=true");
    await screen.findByDisplayValue("Budget", {}, slow);
    const names = screen.getAllByRole("textbox", { name: "Task name" });
    expect(names.map((input) => (input as HTMLInputElement).value)).toEqual(["Launch", "Budget"]);
  });
});
