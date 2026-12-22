import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { write } from "../../testing/rich-text.js";
import { addDays, parseIsoDate, todayIsoDate } from "../../lib/iso-date.js";
import { dueLabel, dueTone } from "../../lib/due-date.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "member");
const project = fakeProject("Devidian", "DEV", { memberIds: [jane.id, john.id] });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp() {
  const task = fakeTask("DEV", 1, "Write the setup guide");
  const api = installFakeApi({ projects: [project], members: [jane, john], tasks: [task] });
  return { api, task };
}

// The row and the panel both have the fields; these helpers use the row's.
async function inRow() {
  return within(await screen.findByRole("list", { name: "Tasks" }, slow));
}

describe("task details", () => {
  it("opens the panel from a row and closes it again", async () => {
    setUp();
    const router = renderApp("/projects/DEV/list");

    fireEvent.click(await screen.findByRole("button", { name: "Open DEV-1" }, slow));
    const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);

    expect(within(panel).getByDisplayValue("Write the setup guide")).toBeDefined();
    expect(router.state.location.search).toEqual({ task: 1 });
    fireEvent.click(within(panel).getByRole("button", { name: "Close details" }));
    await waitFor(() => {
      expect(screen.queryByRole("complementary", { name: "DEV-1 details" })).toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: "Open DEV-1" }));
    await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("complementary", { name: "DEV-1 details" })).toBeNull();
    });
  });

  it("copies a link to the task", async () => {
    setUp();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderApp("/projects/DEV/list?task=1");

    const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
    fireEvent.click(within(panel).getByRole("button", { name: "Copy task link" }));

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/tasks/DEV-1`);
  });

  it("assigns several people from the list and shows them in the panel", async () => {
    const { task } = setUp();
    renderApp("/projects/DEV/list?task=1");

    fireEvent.click((await inRow()).getByRole("button", { name: "Assign DEV-1" }));
    const picker = await screen.findByRole("dialog", { name: "Assignees for DEV-1" });
    fireEvent.click(within(picker).getByRole("button", { name: "John Doe" }));
    await waitFor(() => {
      expect(task.assignees.map((person) => person.name)).toEqual(["John Doe"]);
    });
    fireEvent.click(within(picker).getByRole("button", { name: "Jane Doe" }));

    const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
    expect(await within(panel).findByText("John Doe, Jane Doe")).toBeDefined();

    fireEvent.click(within(picker).getByRole("button", { name: "John Doe" }));
    await waitFor(() => {
      expect(task.assignees.map((person) => person.name)).toEqual(["Jane Doe"]);
    });
  });

  it("sets a due date and saves the description", async () => {
    const { task } = setUp();
    renderApp("/projects/DEV/list?task=1");
    const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);

    const due = addDays(todayIsoDate(), 3);
    fireEvent.click((await inRow()).getByRole("button", { name: "Due date for DEV-1" }));
    const calendar = await screen.findByRole("dialog", { name: "Pick a due date for DEV-1" });
    const day = parseIsoDate(due).toLocaleDateString("en-GB", { dateStyle: "long" });
    fireEvent.click(within(calendar).getByRole("button", { name: day }));
    await waitFor(() => {
      expect(task.dueDate).toBe(due);
    });
    // It stays open for a start date, a time or repeating.
    fireEvent.keyDown(calendar, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    const description = within(panel).getByLabelText("Description");
    write(description, "Cover **Docker** and Caddy.");
    fireEvent.blur(description);
    await waitFor(() => {
      expect(task.description).toBe("Cover **Docker** and Caddy.");
    });

    fireEvent.click(within(panel).getByRole("button", { name: "Clear due date" }));
    await waitFor(() => {
      expect(task.dueDate).toBeNull();
    });
  });
});

describe("due date labels", () => {
  it("names nearby days and flags overdue ones", () => {
    const today = "2026-12-16";

    expect(dueLabel("2026-12-15", today)).toBe("Yesterday");
    expect(dueLabel("2026-12-16", today)).toBe("Today");
    expect(dueLabel("2026-12-17", today)).toBe("Tomorrow");
    expect(dueLabel("2026-12-24", today)).toBe("24 Dec");
    expect(dueLabel("2027-01-02", today)).toBe("2 Jan 2027");
    expect(dueTone("2026-12-01", today)).toBe("overdue");
    expect(dueTone("2026-12-17", today)).toBe("soon");
    expect(dueTone("2026-12-31", today)).toBe("later");
  });
});
