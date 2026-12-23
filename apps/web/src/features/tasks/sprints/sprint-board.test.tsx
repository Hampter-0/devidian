import type { Sprint } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeMember } from "../../../testing/fake-members.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeSprint } from "../../../testing/fake-sprints.js";
import { fakeTask } from "../../../testing/fake-tasks.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const project = fakeProject("Devidian", "DEV", { memberIds: [jane.id] });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setUp(state: Sprint["state"]) {
  const sprint = fakeSprint("DEV", "Sprint 1", {
    state,
    goal: "A happy hampter",
    startDate: "2026-12-14",
    endDate: "2026-12-27",
  });
  const feed = { ...fakeTask("DEV", 1, "Feed the hampter"), sprint, estimate: 3 };
  const clean = {
    ...fakeTask("DEV", 2, "Clean the cage"),
    sprint,
    estimate: 5,
    completed: true,
    completedAt: "2026-12-20T10:00:00.000Z",
  };
  const wheel = fakeTask("DEV", 3, "Buy a new wheel");
  return installFakeApi({
    projects: [project],
    members: [jane],
    tasks: [feed, clean, wheel],
    sprints: [sprint],
  });
}

function shownView() {
  const views = within(screen.getByRole("group", { name: "Sprint view" }));
  return views.getByRole("button", { pressed: true }).textContent;
}

async function openBoard(search = "") {
  renderApp(`/projects/DEV/sprints${search}`);
  return within(await screen.findByRole("region", { name: "Current sprint" }, slow));
}

describe("the sprint board", () => {
  it("opens while a sprint is running, with only its tasks", async () => {
    setUp("active");
    const heading = await openBoard();
    expect(shownView()).toBe("Board");
    expect(heading.getByText("4 days left")).toBeDefined();
    expect(heading.getByText("5 of 8 points done")).toBeDefined();
    expect(heading.getByText("A happy hampter")).toBeDefined();
    expect(screen.getByText("Feed the hampter")).toBeDefined();
    expect(screen.getByText("Clean the cage")).toBeDefined();
    expect(screen.queryByText("Buy a new wheel")).toBeNull();
  });

  it("puts a new task in the sprint", async () => {
    const api = setUp("active");
    await openBoard();
    const [add] = screen.getAllByRole("button", { name: "Add task" });
    if (add) {
      fireEvent.click(add);
    }
    const input = await screen.findByRole("textbox", { name: "New task name" });
    fireEvent.change(input, { target: { value: "Buy hay" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(api.tasks.find(({ title }) => title === "Buy hay")?.sprint?.name).toBe("Sprint 1");
    });
  });

  it("counts the completed tasks it hides", async () => {
    setUp("active");
    const heading = await openBoard("?show=incomplete");
    expect(screen.queryByText("Clean the cage")).toBeNull();
    expect(heading.getByText("5 of 8 points done")).toBeDefined();
  });

  it("switches to the planning and back", async () => {
    setUp("active");
    await openBoard();
    fireEvent.click(screen.getByRole("button", { name: "Planning" }));
    expect(await screen.findByRole("region", { name: "Backlog" })).toBeDefined();
    fireEvent.click(screen.getByRole("link", { name: "Open board" }));
    expect(await screen.findByRole("region", { name: "Current sprint" })).toBeDefined();
  });

  it("shows the planning once the sprint is completed", async () => {
    const api = setUp("active");
    const heading = await openBoard();
    fireEvent.click(heading.getByRole("button", { name: "Complete sprint" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Complete Sprint 1?" }));
    fireEvent.click(dialog.getByRole("button", { name: "Complete sprint" }));
    const backlog = within(await screen.findByRole("region", { name: "Backlog" }));
    expect(backlog.getByDisplayValue("Feed the hampter")).toBeDefined();
    expect(api.sprints[0]?.state).toBe("completed");
  });
});

describe("without a running sprint", () => {
  it("opens the planning and shows the board once one starts", async () => {
    setUp("planned");
    renderApp("/projects/DEV/sprints");
    const start = await screen.findByRole("button", { name: "Start sprint" }, slow);
    expect(shownView()).toBe("Planning");
    fireEvent.click(start);
    const dialog = within(await screen.findByRole("dialog", { name: "Start sprint" }));
    fireEvent.click(dialog.getByRole("button", { name: "Start sprint" }));
    expect(await screen.findByRole("region", { name: "Current sprint" })).toBeDefined();
    expect(shownView()).toBe("Board");
  });

  it("tells on the board how to get one", async () => {
    setUp("planned");
    renderApp("/projects/DEV/sprints?view=board");
    expect(await screen.findByText("No sprint is running", {}, slow)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Go to planning" }));
    expect(await screen.findByRole("region", { name: "Backlog" })).toBeDefined();
  });
});
