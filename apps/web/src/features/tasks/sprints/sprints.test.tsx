import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dragOverAt } from "../../../testing/drag.js";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeMember } from "../../../testing/fake-members.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeSprint } from "../../../testing/fake-sprints.js";
import { fakeTask } from "../../../testing/fake-tasks.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const project = fakeProject("Devidian", "DEV", { memberIds: [jane.id] });
const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setUp() {
  const current = fakeSprint("DEV", "Sprint 1", {
    state: "active",
    goal: "A happy hampter",
    startDate: "2026-12-14",
    endDate: "2026-12-27",
  });
  const next = fakeSprint("DEV", "Sprint 2");
  const feed = { ...fakeTask("DEV", 1, "Feed the hampter"), sprint: current, estimate: 3 };
  const clean = {
    ...fakeTask("DEV", 2, "Clean the cage"),
    sprint: current,
    estimate: 5,
    completed: true,
    completedAt: "2026-12-20T10:00:00.000Z",
  };
  const wheel = fakeTask("DEV", 3, "Buy a new wheel");
  const api = installFakeApi({
    projects: [project],
    members: [jane],
    tasks: [feed, clean, wheel],
    sprints: [current, next],
  });
  return { api, current, next, feed, clean, wheel };
}

async function open(path = "/projects/DEV/sprints?view=planning") {
  renderApp(path);
  await screen.findByRole("heading", { name: "Sprint 1" }, slow);
}

function part(name: string) {
  return within(screen.getByRole("region", { name }));
}

// A dialog that closes hides the page for a moment.
async function partLater(name: string) {
  return within(await screen.findByRole("region", { name }));
}

function rowOf(title: string) {
  const row = screen.getByDisplayValue(title).closest("li")?.querySelector("[draggable]");
  if (!row) {
    throw new Error(`No row of ${title}`);
  }
  return row;
}

// Menus open on pointer down.
function openMenu(button: HTMLElement) {
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
}

async function typeTask(title: string) {
  const input = await screen.findByRole("textbox", { name: "New task name" });
  fireEvent.change(input, { target: { value: title } });
  fireEvent.keyDown(input, { key: "Enter" });
}

describe("the sprints page", () => {
  it("shows the current sprint, the planned ones and the backlog", async () => {
    setUp();
    await open();
    const current = part("Sprint 1");
    expect(current.getByText("4 days left")).toBeDefined();
    expect(current.getByText("2 tasks · 8 points")).toBeDefined();
    expect(current.getByText("5 of 8 points done")).toBeDefined();
    expect(current.getByText("A happy hampter")).toBeDefined();
    expect(current.getByDisplayValue("Feed the hampter")).toBeDefined();
    expect(part("Sprint 2").getByText("Drag tasks here to plan this sprint.")).toBeDefined();
    expect(part("Backlog").getByDisplayValue("Buy a new wheel")).toBeDefined();
    // One sprint runs at a time.
    const start = part("Sprint 2").getByRole("button", { name: "Start sprint" });
    expect(start.hasAttribute("disabled")).toBe(true);
  });

  it("plans a task by dragging it into a sprint", async () => {
    const { wheel, next } = setUp();
    await open();
    fireEvent.dragStart(rowOf("Buy a new wheel"), { dataTransfer });
    const empty = part("Sprint 2").getByText("Drag tasks here to plan this sprint.");
    dragOverAt(empty, dataTransfer, "middle");
    fireEvent.drop(empty, { dataTransfer });
    expect(await (await partLater("Sprint 2")).findByDisplayValue("Buy a new wheel")).toBeDefined();
    await waitFor(() => {
      expect(wheel.sprint?.id).toBe(next.id);
    });
    expect(part("Backlog").getByText("The backlog is empty.")).toBeDefined();
  });

  it("adds a task to a sprint", async () => {
    const { api } = setUp();
    await open();
    fireEvent.click(part("Sprint 2").getByRole("button", { name: "Add task" }));
    await typeTask("Buy hay");
    expect(await (await partLater("Sprint 2")).findByDisplayValue("Buy hay")).toBeDefined();
    await waitFor(() => {
      expect(api.tasks.find(({ title }) => title === "Buy hay")?.sprint?.name).toBe("Sprint 2");
    });
  });

  it("creates a sprint that follows the last one", async () => {
    const { api } = setUp();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "New sprint" }));
    const dialog = within(await screen.findByRole("dialog", { name: "New sprint" }));
    expect(dialog.getByLabelText<HTMLInputElement>("Name").value).toBe("Sprint 3");
    expect(dialog.getByRole("button", { name: "First day: 28 Dec" })).toBeDefined();
    fireEvent.change(dialog.getByLabelText("Goal"), { target: { value: "A bigger cage" } });
    fireEvent.click(dialog.getByRole("button", { name: "Create sprint" }));
    expect(await screen.findByRole("heading", { name: "Sprint 3" })).toBeDefined();
    expect(api.sprints.at(-1)).toMatchObject({
      goal: "A bigger cage",
      startDate: "2026-12-28",
      endDate: "2027-01-10",
    });
  });

  it("completes the sprint, moves its open tasks and starts the next", async () => {
    const { api, current, next } = setUp();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Complete sprint" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Complete Sprint 1?" }));
    expect(dialog.getByText("1 of 2 tasks are done.")).toBeDefined();
    fireEvent.click(dialog.getByRole("button", { name: "Complete sprint" }));
    expect(
      await (await partLater("Sprint 2")).findByDisplayValue("Feed the hampter"),
    ).toBeDefined();
    expect(current.state).toBe("completed");

    // The completed one is folded, with what was done in it.
    expect(screen.queryByDisplayValue("Clean the cage")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Expand Sprint 1" }));
    expect(part("Sprint 1").getByDisplayValue("Clean the cage")).toBeDefined();
    expect(part("Sprint 1").queryByRole("button", { name: "Add task" })).toBeNull();

    fireEvent.click(part("Sprint 2").getByRole("button", { name: "Start sprint" }));
    const start = within(await screen.findByRole("dialog", { name: "Start sprint" }));
    fireEvent.click(start.getByRole("button", { name: "Start sprint" }));
    expect(await (await partLater("Sprint 2")).findByText("Current")).toBeDefined();
    expect(api.sprints.find(({ id }) => id === next.id)?.state).toBe("active");
  });

  it("deletes a sprint and puts its tasks in the backlog", async () => {
    setUp();
    await open();
    openMenu(screen.getByRole("button", { name: "Actions for Sprint 1" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete sprint" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Delete Sprint 1?" }));
    fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
    expect(await (await partLater("Backlog")).findByDisplayValue("Feed the hampter")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Sprint 1" })).toBeNull();
  });
});

describe("the current sprint", () => {
  it("is a filter on the board, and new tasks go in it", async () => {
    const { api } = setUp();
    await open("/projects/DEV/board?sprint=current");
    const bar = part("Current sprint");
    expect(bar.getByText("5 of 8 points done")).toBeDefined();
    expect(screen.getByText("Feed the hampter")).toBeDefined();
    expect(screen.queryByText("Buy a new wheel")).toBeNull();
    const [add] = screen.getAllByRole("button", { name: "Add task" });
    if (add) {
      fireEvent.click(add);
    }
    await typeTask("Buy hay");
    await waitFor(() => {
      expect(api.tasks.find(({ title }) => title === "Buy hay")?.sprint?.name).toBe("Sprint 1");
    });
  });

  it("can be changed in the task's panel", async () => {
    const { feed } = setUp();
    await open("/projects/DEV/list?sprint=current&task=1");
    const picker = await screen.findByRole("button", { name: "Sprint of DEV-1: Sprint 1" }, slow);
    openMenu(picker);
    fireEvent.click(await screen.findByText("Backlog"));
    await waitFor(() => {
      expect(feed.sprint).toBeNull();
    });
  });
});
