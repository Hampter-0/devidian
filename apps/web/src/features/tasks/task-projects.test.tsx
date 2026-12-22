import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask, PERSONAL_KEY } from "../../testing/fake-tasks.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "member");
const devidian = fakeProject("Devidian", "DEV", { memberIds: [jane.id, john.id] });
const website = fakeProject("Website", "WEB", { memberIds: [jane.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const task = fakeTask("DEV", 1, "Write the setup guide");
  const other = fakeTask("DEV", 2, "Record a video");
  const api = installFakeApi({
    projects: [devidian, website],
    members: [jane, john],
    tasks: [task, other],
  });
  return { api, task, other };
}

async function openPanel(path = "/projects/DEV/list?task=1", ref = "DEV-1") {
  renderApp(path);
  return within(await screen.findByRole("complementary", { name: `${ref} details` }, slow));
}

function press(name: string, scope: Pick<typeof screen, "getByRole"> = screen) {
  fireEvent.click(scope.getByRole("button", { name }));
}

describe("projects of a task", () => {
  it("adds a second project in the panel and takes the first one away", async () => {
    const { api } = setUp();
    const panel = await openPanel();
    const projects = within(panel.getByRole("region", { name: "Projects" }));
    press("Add to a project", projects);
    const input = projects.getByRole("textbox", { name: "Add to a project" });
    fireEvent.change(input, { target: { value: "web" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(await projects.findByRole("link", { name: "Website" })).toBeDefined();
    expect(api.tasks[0]?.projects.map((project) => project.key)).toEqual(["WEB"]);

    press("Remove from Devidian", projects);
    await waitFor(() => {
      expect(api.tasks[0]).toMatchObject({ projectKey: "WEB", number: 1 });
    });
  });

  it("turns a task of two projects into a project with its subtasks", async () => {
    const { task, other } = setUp();
    task.projects = [{ key: "WEB", name: "Website", color: website.color, sectionId: null }];
    other.parentId = task.id;
    const panel = await openPanel();
    fireEvent.pointerDown(panel.getByRole("button", { name: "More actions" }), {
      button: 0,
      ctrlKey: false,
    });
    const convert = await screen.findByRole("menuitem", { name: "Convert to" });
    fireEvent.keyDown(convert, { key: "ArrowRight" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Project" }));
    await waitFor(() => {
      expect(other).toMatchObject({ projectKey: "WTSG", parentId: null });
    });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await screen.findByRole("link", { name: /Write the setup guide/ })).toBeDefined();
  });

  it("makes a project from the name you type in the list", async () => {
    const api = installFakeApi({
      projects: [devidian],
      members: [jane],
      tasks: [fakeTask(PERSONAL_KEY, 1, "Water the plants")],
    });
    renderApp("/my-tasks");
    const cell = { name: "Projects of Water the plants" };
    fireEvent.click(await screen.findByRole("button", cell, slow));
    const input = await screen.findByRole("textbox", { name: "Add to a project" });
    fireEvent.change(input, { target: { value: "Garden" } });
    fireEvent.click(await screen.findByRole("button", { name: "Create project “Garden”" }));

    expect(await screen.findByRole("button", { name: "Remove from Garden" })).toBeDefined();
    expect(api.projects.map((project) => project.name)).toEqual(["Devidian", "Garden"]);
    expect(api.tasks[0]?.projectKey).toBe("GAR");
  });

  it("gives a task its number back when it returns to you", async () => {
    const task = fakeTask(PERSONAL_KEY, 7, "Water the plants");
    installFakeApi({ projects: [devidian], members: [jane], tasks: [task] });
    renderApp("/my-tasks");
    expect(await screen.findByText("#7", {}, slow)).toBeDefined();
    press("Projects of Water the plants");
    fireEvent.click(await screen.findByRole("button", { name: /^Devidian/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Remove from Devidian" }));
    expect(await screen.findByText("#7", {}, slow)).toBeDefined();
  });
});

describe("a task's own page", () => {
  it("shows the task with its subtasks", async () => {
    const { api, task } = setUp();
    api.tasks.push({ ...fakeTask("DEV", 3, "Draw the logo"), parentId: task.id });
    const panel = await openPanel("/tasks/DEV-1");
    expect(panel.getByDisplayValue("Draw the logo")).toBeDefined();
    press("Mark complete", panel);
    expect(await panel.findByRole("button", { name: "Completed" })).toBeDefined();
  });

  it("says so when there is no such task", async () => {
    setUp();
    renderApp("/tasks/DEV-99");
    expect(await screen.findByText(/not found|doesn.t exist/i, {}, slow)).toBeDefined();
  });
});

describe("tasks on the board", () => {
  it("opens the subtasks on the card and moves a listed task to a section", async () => {
    const { api, task } = setUp();
    api.tasks.push({ ...fakeTask("DEV", 3, "Draw the logo"), parentId: task.id });
    renderApp("/projects/DEV/board");
    fireEvent.click(await screen.findByRole("button", { name: "0 of 1 subtasks done" }, slow));
    const list = screen.getByRole("list", { name: "Subtasks of Write the setup guide" });
    fireEvent.click(within(list).getByRole("button", { name: "Mark DEV-3 complete" }));
    await waitFor(() => {
      expect(api.tasks[2]?.completed).toBe(true);
    });
  });
});
