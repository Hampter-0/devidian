import { cleanup, createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeMember } from "../../../testing/fake-members.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeSection } from "../../../testing/fake-sections.js";
import { fakeTask, PERSONAL_KEY } from "../../../testing/fake-tasks.js";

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
  const todo = fakeSection("DEV", "To do", 1);
  const feed = { ...fakeTask("DEV", 1, "Feed the hampter"), dueDate: "2026-12-24" };
  const clean = {
    ...fakeTask("DEV", 2, "Clean the cage"),
    startDate: "2026-12-21",
    dueDate: "2026-12-23",
  };
  const wheel = { ...fakeTask("DEV", 3, "Buy a new wheel"), sectionId: todo.id };
  const api = installFakeApi({
    projects: [project],
    members: [jane],
    tasks: [feed, clean, wheel],
    sections: [todo],
  });
  return { api, todo, feed, clean, wheel };
}

async function open(path = "/projects/DEV/calendar") {
  renderApp(path);
  await screen.findByRole("heading", { name: "December 2026" }, slow);
}

function weekOf(monday: string) {
  const week = document.querySelector<HTMLElement>(`[data-week="${monday}"]`);
  if (!week) {
    throw new Error(`No week of ${monday}`);
  }
  return week;
}

// The test DOM has no layout, so a box gets a width of 100 a day and the event a place in it.
function fireAt(type: "dragStart" | "dragOver" | "drop", box: Element, column: number) {
  box.getBoundingClientRect = () => new DOMRect(0, 0, 700, 100);
  const event = createEvent[type](box, { dataTransfer });
  Object.defineProperty(event, "clientX", { value: column * 100 + 50 });
  fireEvent(box, event);
}

function drag(from: Element, box: HTMLElement, column: number) {
  fireAt("dragStart", from, 0);
  fireAt("dragOver", box, column);
  fireAt("drop", box, column);
}

function tile(ref: string) {
  const [button] = screen.getAllByRole("button", { name: `Open ${ref}` });
  const box = button?.closest("[draggable]");
  if (!box) {
    throw new Error(`No ${ref} on the calendar`);
  }
  return box;
}

function pressDay(day: string) {
  const square = document.querySelector(`[data-day="${day}"]`);
  if (!square) {
    throw new Error(`No ${day} on the calendar`);
  }
  fireEvent.click(square);
}

async function pick(menu: string, item: string) {
  fireEvent.keyDown(screen.getByRole("button", { name: menu }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

describe("the month view", () => {
  it("shows tasks in the week they are due and opens one", async () => {
    setUp();
    await open();
    const week = within(weekOf("2026-12-21"));
    expect(week.getByText("Feed the hampter")).toBeDefined();
    expect(week.getByText("Clean the cage")).toBeDefined();
    expect(screen.queryByText("Buy a new wheel")).toBeNull();
    fireEvent.click(week.getByRole("button", { name: "Open DEV-1" }));
    // Searching all these days by role takes so long that the panel hardly gets time to render.
    await waitFor(() => {
      expect(document.querySelector('[aria-label="DEV-1 details"]')).not.toBeNull();
    }, slow);
  });

  it("adds a task on the day that was clicked", async () => {
    const { api, todo } = setUp();
    api.tasks.forEach((task) => (task.sectionId = todo.id));
    await open();
    pressDay("2026-12-29");
    const input = screen.getByRole("textbox", { name: "New task name" });
    fireEvent.change(input, { target: { value: "Water the plants" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await within(weekOf("2026-12-28")).findByText("Water the plants")).toBeDefined();
    expect(screen.queryByRole("textbox", { name: "New task name" })).toBeNull();
    expect(api.tasks.at(-1)).toMatchObject({ dueDate: "2026-12-29", sectionId: todo.id });
  });

  it("moves a task with all of its days", async () => {
    const { clean } = setUp();
    await open();
    drag(tile("DEV-2"), weekOf("2026-12-28"), 0);
    expect(await within(weekOf("2026-12-28")).findByText("Clean the cage")).toBeDefined();
    await waitFor(() => {
      expect(clean).toMatchObject({ startDate: "2026-12-28", dueDate: "2026-12-30" });
    });
  });

  it("stretches a task by its end", async () => {
    const { feed } = setUp();
    await open();
    const [, end] = tile("DEV-1").querySelectorAll("[data-stretch]");
    expect(end).toBeDefined();
    drag(end ?? document.body, weekOf("2026-12-21"), 5);
    await waitFor(() => {
      expect(feed).toMatchObject({ startDate: "2026-12-24", dueDate: "2026-12-26" });
    });
  });

  it("goes to other months and back to today", async () => {
    setUp();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(await screen.findByRole("heading", { name: "January 2027" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(await screen.findByRole("heading", { name: "February 2027" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(await screen.findByRole("heading", { name: "December 2026" })).toBeDefined();
  });
});

describe("tasks without a date", () => {
  it("lists them by section and gives one a date when it is dropped on a day", async () => {
    const { wheel } = setUp();
    await open();
    fireEvent.click(screen.getByRole("button", { name: "No date (1)" }));
    const panel = within(screen.getByRole("complementary", { name: "Tasks without a date" }));
    expect(panel.getByRole("heading", { name: "To do" })).toBeDefined();
    drag(tile("DEV-3"), weekOf("2026-12-21"), 4);
    expect(await screen.findByRole("button", { name: "No date (0)" })).toBeDefined();
    await waitFor(() => {
      expect(wheel).toMatchObject({ startDate: null, dueDate: "2026-12-25" });
    });
  });
});

describe("the week view", () => {
  it("shows a column per day with long tasks on top", async () => {
    setUp();
    await open();
    await pick("Months", "Weeks");
    const thursday = within(await screen.findByRole("group", { name: "24 December 2026" }));
    expect(thursday.getByText("Feed the hampter")).toBeDefined();
    const wednesday = within(screen.getByRole("group", { name: "23 December 2026" }));
    expect(wednesday.queryByText("Clean the cage")).toBeNull();
    expect(screen.getByText("Clean the cage")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.getByRole("group", { name: "28 December 2026" })).toBeDefined();
    expect(screen.queryByText("Feed the hampter")).toBeNull();
  });

  it("hides weekends and shows tasks only on their last day, and remembers it", async () => {
    setUp();
    await open();
    await pick("Months", "Weeks");
    await screen.findByRole("group", { name: "26 December 2026" });
    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    fireEvent.click(await screen.findByRole("switch", { name: "Show weekends" }));
    fireEvent.click(screen.getByRole("switch", { name: "Show tasks on all their days" }));
    cleanup();
    await open();
    expect(screen.queryByRole("group", { name: "26 December 2026" })).toBeNull();
    const wednesday = within(screen.getByRole("group", { name: "23 December 2026" }));
    expect(wednesday.getByText("Clean the cage")).toBeDefined();
  });
});

describe("colours", () => {
  it("colours tasks by priority or by label", async () => {
    const { feed } = setUp();
    feed.priority = "urgent";
    feed.labels = [{ id: "docs", name: "docs", color: "#3b82f6" }];
    await open();
    expect((tile("DEV-1") as HTMLElement).style.backgroundColor).toBe("rgb(248, 113, 113)");
    expect(screen.queryByRole("img", { name: "docs" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    const choice = await screen.findByRole("button", { name: "Colour tasks by: Priority" });
    fireEvent.keyDown(choice, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "First label" }));
    expect((tile("DEV-1") as HTMLElement).style.backgroundColor).toBe("rgb(59, 130, 246)");
  });
});

describe("the calendar of My tasks", () => {
  it("shows your own tasks and adds one to them", async () => {
    const { api } = setUp();
    api.tasks.push({ ...fakeTask(PERSONAL_KEY, 1, "Call the vet"), dueDate: "2026-12-22" });
    await open("/my-tasks/calendar");
    expect(await screen.findByText("Call the vet")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    const input = screen.getByRole("textbox", { name: "New task name" });
    fireEvent.change(input, { target: { value: "Buy hay" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByText("Buy hay")).toBeDefined();
    expect(api.tasks.at(-1)).toMatchObject({ projectKey: PERSONAL_KEY, dueDate: "2026-12-23" });
  });
});
