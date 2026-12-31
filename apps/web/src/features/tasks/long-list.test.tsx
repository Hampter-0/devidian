import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeSection } from "../../testing/fake-sections.js";
import { fakeTask } from "../../testing/fake-tasks.js";

// Every end of a list that is waiting to come near the screen.
const waiting = new Set<() => void>();

class FakeIntersectionObserver {
  private near: () => void;
  constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
    this.near = () => {
      tell([{ isIntersecting: true }]);
    };
  }
  observe() {
    waiting.add(this.near);
  }
  disconnect() {
    waiting.delete(this.near);
  }
}

function scrollDown() {
  act(() => {
    for (const near of [...waiting]) {
      near();
    }
  });
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  const todo = fakeSection("DEV", "To do", 1);
  const tasks = Array.from({ length: 120 }, (_, index) => ({
    ...fakeTask("DEV", index + 1, `Hampter ${String(index + 1)}`),
    sectionId: todo.id,
  }));
  const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });
  installFakeApi({ projects: [project], tasks, sections: [todo] });
});

afterEach(() => {
  cleanup();
  waiting.clear();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const column = async () => within(await screen.findByRole("list", { name: "To do tasks" }, slow));

it("draws the cards of a full column as you scroll", async () => {
  renderApp("/projects/DEV/board");
  const cards = await column();
  expect(cards.getAllByRole("listitem")).toHaveLength(50);
  scrollDown();
  expect(cards.getAllByRole("listitem")).toHaveLength(100);
  scrollDown();
  expect(cards.getAllByRole("listitem")).toHaveLength(120);
  expect(waiting.size).toBe(0);
});

it("shows a new task under all the others", async () => {
  renderApp("/projects/DEV/board");
  const cards = await column();
  fireEvent.click(cards.getByRole("button", { name: "Add task" }));
  expect(cards.getByText("Hampter 120")).toBeDefined();
  const input = cards.getByLabelText("New task name");
  fireEvent.change(input, { target: { value: "One more" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(await cards.findByText("One more")).toBeDefined();
  fireEvent.keyDown(cards.getByLabelText("New task name"), { key: "Escape" });
  expect(cards.queryByLabelText("New task name")).toBeNull();
  expect(cards.getByText("One more")).toBeDefined();
});

it("does the same for the list and the timeline", async () => {
  renderApp("/projects/DEV/list");
  const rows = await column();
  expect(rows.queryByRole("textbox", { name: /120/ })).toBeNull();
  expect(rows.getAllByRole("button", { name: /^Mark DEV-/ })).toHaveLength(50);
  cleanup();
  waiting.clear();
  renderApp("/projects/DEV/timeline");
  const timeline = within(await screen.findByRole("region", { name: "To do" }, slow));
  expect(timeline.getAllByRole("listitem")).toHaveLength(50);
  scrollDown();
  expect(timeline.getAllByRole("listitem")).toHaveLength(100);
});
