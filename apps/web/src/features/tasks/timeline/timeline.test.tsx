import { cleanup, createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeMember } from "../../../testing/fake-members.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeSection } from "../../../testing/fake-sections.js";
import { fakeTask } from "../../../testing/fake-tasks.js";
import { dependencyPath } from "./dependency-path.js";
import { daysToShow, monthsIn, placeOf } from "./timeline-days.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const project = fakeProject("Devidian", "DEV", { memberIds: [jane.id] });
const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };
const DAY = 40;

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
  const todo = fakeSection("DEV", "To do", 1);
  const hay = {
    ...fakeTask("DEV", 1, "Buy hay"),
    startDate: "2026-12-21",
    dueDate: "2026-12-23",
  };
  const link = { ...hay, projectName: "Devidian" };
  const feed = {
    ...fakeTask("DEV", 2, "Feed the hampter"),
    startDate: "2026-12-22",
    dueDate: "2026-12-24",
    blockedBy: [link],
  };
  const wheel = { ...fakeTask("DEV", 3, "Buy a new wheel"), sectionId: todo.id };
  const api = installFakeApi({
    projects: [project],
    members: [jane],
    tasks: [hay, feed, wheel],
    sections: [todo],
  });
  renderApp("/projects/DEV/timeline");
  return { api, hay, feed };
}

function track(ref: string) {
  const found = document.querySelector<HTMLElement>(`[data-track="${ref}"]`);
  if (!found) {
    throw new Error(`No row for ${ref}`);
  }
  return found;
}

// The days start on this Monday, four weeks and a bit before today.
const FIRST = "2026-11-23";
const columnOf = (day: string) => (Date.parse(day) - Date.parse(FIRST)) / 86_400_000;

function fireAt(type: "dragStart" | "dragOver" | "drop" | "click", box: Element, column: number) {
  const count = daysToShow([], "2026-12-23").length;
  box.getBoundingClientRect = () => new DOMRect(0, 0, count * DAY, 44);
  const event = createEvent[type](box, { dataTransfer });
  Object.defineProperty(event, "clientX", { value: (column + 0.5) * DAY });
  fireEvent(box, event);
}

describe("the timeline", () => {
  it("shows tasks per section, as long as they take", async () => {
    setUp();
    await screen.findByRole("region", { name: "Timeline" }, slow);
    const bar = within(track("DEV-1")).getByRole("button", { name: "Open DEV-1" });
    const place = bar.closest<HTMLElement>(".absolute");
    expect(place?.style.width).toBe(`${String(3 * DAY)}px`);
    expect(place?.style.left).toBe(`${String(columnOf("2026-12-21") * DAY)}px`);
    expect(within(screen.getByRole("region", { name: "To do" })).getByText("Buy a new wheel"));
    fireEvent.click(screen.getByRole("button", { name: "Collapse To do" }));
    expect(screen.queryByText("Buy a new wheel")).toBeNull();
  });

  it("says at the left, under the names, that there are no tasks", async () => {
    installFakeApi({ projects: [project], members: [jane] });
    renderApp("/projects/DEV/timeline");
    const text = await screen.findByText("No tasks yet", {}, slow);
    expect(text.closest(".sticky")?.className).toContain("left-0");
  });

  describe("on a phone", () => {
    beforeEach(() => {
      vi.stubGlobal("matchMedia", (query: string) =>
        Object.assign(new EventTarget(), { matches: query.includes("max-width: 767px") }),
      );
    });

    it("has titles next to the bars and only tasks with dates", async () => {
      const { api } = setUp();
      await screen.findByRole("region", { name: "Timeline" }, slow);
      expect(within(track("DEV-1")).getByText("Buy hay")).toBeDefined();
      expect(document.querySelector('[data-track="DEV-3"]')).toBeNull();
      const short = api.tasks[1];
      cleanup();
      installFakeApi({
        projects: [project],
        members: [jane],
        tasks: [{ ...fakeTask("DEV", 2, "Feed"), ...short, startDate: null }],
      });
      renderApp("/projects/DEV/timeline");
      await screen.findByRole("region", { name: "Timeline" }, slow);
      const bar = within(track("DEV-2")).getByRole("button", { name: "Open DEV-2" });
      expect(bar.textContent).toBe("");
      expect(within(track("DEV-2")).getByText("Feed the hampter")).toBeDefined();
    });

    it("says above the days that nothing is planned", async () => {
      installFakeApi({
        projects: [project],
        members: [jane],
        tasks: [fakeTask("DEV", 1, "Buy hay")],
      });
      renderApp("/projects/DEV/timeline");
      const text = await screen.findByText("Nothing planned", {}, slow);
      expect(screen.getByRole("region", { name: "Timeline" }).contains(text)).toBe(false);
    });
  });

  it("marks a task that starts before it can", async () => {
    setUp();
    await screen.findByRole("region", { name: "Timeline" }, slow);
    expect(document.querySelector("[data-dependency]")?.hasAttribute("data-late")).toBe(true);
  });

  it("moves a task by dragging and plans one by clicking a day", async () => {
    const { api } = setUp();
    await screen.findByRole("region", { name: "Timeline" }, slow);
    const bar = within(track("DEV-1")).getByRole("button", { name: "Open DEV-1" });
    const task = bar.closest<HTMLElement>("[draggable]") ?? bar;
    task.getBoundingClientRect = () => new DOMRect(0, 0, 3 * DAY, 36);
    const start = createEvent.dragStart(task, { dataTransfer });
    Object.defineProperty(start, "clientX", { value: 10 });
    fireEvent(task, start);
    fireAt("dragOver", track("DEV-1"), columnOf("2026-12-28"));
    fireAt("drop", track("DEV-1"), columnOf("2026-12-28"));
    await waitFor(() => {
      expect(api.tasks[0]).toMatchObject({ startDate: "2026-12-28", dueDate: "2026-12-30" });
    });

    fireAt("click", track("DEV-3"), columnOf("2027-01-04"));
    await waitFor(() => {
      expect(api.tasks[2]?.dueDate).toBe("2027-01-04");
    });
    fireAt("click", track("DEV-3"), columnOf("2027-01-08"));
    expect(api.tasks[2]?.dueDate).toBe("2027-01-04");
  });

  it("adds a task and remembers how far it is zoomed out", async () => {
    const { api } = setUp();
    fireEvent.click(await screen.findByRole("button", { name: "Add task" }, slow));
    const field = screen.getByRole("textbox", { name: "New task" });
    fireEvent.change(field, { target: { value: "Clean the cage" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await waitFor(() => {
      expect(api.tasks.at(-1)?.title).toBe("Clean the cage");
    });
    const zoom = screen.getByRole("button", { name: "Weeks" });
    fireEvent.pointerDown(zoom, { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Quarters" }));
    expect(await screen.findByRole("button", { name: "Quarters" })).toBeDefined();
    cleanup();
    renderApp("/projects/DEV/timeline");
    expect(await screen.findByRole("button", { name: "Quarters" }, slow)).toBeDefined();
  });
});

describe("the days of a timeline", () => {
  const far = { ...fakeTask("DEV", 9, "Far"), dueDate: "2226-01-01" };

  it("are whole weeks around today, whatever date a task has", () => {
    const days = daysToShow([], "2026-12-23");
    expect(days[0]).toBe(FIRST);
    expect(days.length % 7).toBe(0);
    expect(days).toContain("2027-04-22");
    expect(daysToShow([far], "2026-12-23").length).toBeLessThan(800);
    expect(monthsIn(days)[0]).toEqual({ day: "2026-11-01", count: 8 });
  });

  it("cut off a task that goes on outside them", () => {
    const days = daysToShow([], "2026-12-23");
    expect(placeOf({ start: "2020-01-01", end: "2026-11-24" }, days)).toEqual({
      start: 0,
      count: 2,
    });
    expect(placeOf({ start: "2020-01-01", end: "2020-01-02" }, days)).toBeUndefined();
    expect(placeOf({ start: "2226-01-01", end: "2226-01-02" }, days)).toBeUndefined();
  });

  it("have lines that go around tasks without room between them", () => {
    const from = { x: 100, y: 22 };
    expect(dependencyPath(from, { x: 200, y: 66 }, 44)).toBe("M100 22H108V66H200");
    expect(dependencyPath(from, { x: 80, y: 66 }, 44)).toBe("M100 22H108V44H72V66H80");
  });
});
