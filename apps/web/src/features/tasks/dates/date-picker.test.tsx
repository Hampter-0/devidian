import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeMember } from "../../../testing/fake-members.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeTask } from "../../../testing/fake-tasks.js";
import { dueTone, rangeLabel } from "../../../lib/due-date.js";
import { NO_DATES } from "./date-changes.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const devidian = fakeProject("Devidian", "DEV", { memberIds: [jane.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

async function openPicker(dates: object) {
  const task = Object.assign(fakeTask("DEV", 1, "Feed the hampter"), dates);
  const api = installFakeApi({ projects: [devidian], members: [jane], tasks: [task] });
  renderApp("/projects/DEV/list?task=1");
  const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
  fireEvent.click(within(panel).getByRole("button", { name: "Due date for DEV-1" }));
  const picker = await screen.findByRole("dialog", { name: "Pick a due date for DEV-1" });
  return { api, task, panel: within(panel), picker: within(picker) };
}

type Scope = Pick<typeof screen, "getByRole">;

function press(name: string, scope: Scope) {
  fireEvent.click(scope.getByRole("button", { name }));
}

function type(label: string, text: string, scope: Scope, role = "textbox") {
  const field = scope.getByRole(role, { name: label });
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyDown(field, { key: "Enter" });
}

describe("the date picker", () => {
  it("sets a start date before the due date", async () => {
    const { task, panel, picker } = await openPicker({ dueDate: "2031-05-20" });
    press("Start date", picker);
    press("12 May 2031", picker);
    expect(await panel.findByText("12 – 20 May 2031")).toBeDefined();
    expect(task).toMatchObject({ startDate: "2031-05-12", dueDate: "2031-05-20" });
  });

  it("takes a typed date and leaves the old one when it makes no sense", async () => {
    const { task, picker } = await openPicker({ dueDate: "2031-05-20" });
    type("Due date", "31/02/31", picker);
    expect(picker.getByRole<HTMLInputElement>("textbox", { name: "Due date" }).value).toBe(
      "20/05/31",
    );
    type("Due date", "3 jun 2031", picker);
    await waitFor(() => {
      expect(task.dueDate).toBe("2031-06-03");
    });
  });

  it("works out the start from how many working days it takes", async () => {
    const { task, picker } = await openPicker({ dueDate: "2026-12-24" });
    press("Task duration is 1d", picker);
    type("Duration in working days", "5", picker);
    await waitFor(() => {
      expect(task.startDate).toBe("2026-12-18");
    });
  });

  it("adds a time and takes it away again", async () => {
    const { task, panel, picker } = await openPicker({ dueDate: "2031-05-20" });
    press("Add time", picker);
    type("Due time", "5pm", picker, "combobox");
    expect(await panel.findByText("20 May 2031 17:00")).toBeDefined();
    press("Remove due time", picker);
    await waitFor(() => {
      expect(task.dueTime).toBeNull();
    });
  });

  it("repeats weekly on the day it is due, and on other days", async () => {
    const { task, picker } = await openPicker({ dueDate: "2031-05-20" });
    press("Set to repeat", picker);
    fireEvent.click(await picker.findByRole("checkbox", { name: "Friday" }));
    await waitFor(() => {
      expect(task.repeat).toEqual({ kind: "weekly", days: [1, 4] });
    });
    fireEvent.pointerDown(picker.getByRole("button", { name: "Repeats: Weekly" }), { button: 0 });
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Monthly" }));
    fireEvent.click(await picker.findByRole("radio", { name: "On day" }));
    await waitFor(() => {
      expect(task.repeat).toEqual({ kind: "monthly", day: 20 });
    });
  });

  it("shows the next round once a repeating task is completed", async () => {
    const { panel } = await openPicker({ dueDate: "2031-05-20", repeat: { kind: "daily" } });
    fireEvent.click(panel.getByRole("button", { name: "Mark complete" }));
    expect(await screen.findByRole("button", { name: "Due date for DEV-2" })).toBeDefined();
  });

  it("clears everything at once", async () => {
    const dates = { startDate: "2031-05-12", dueDate: "2031-05-20", dueTime: "17:00" };
    const { task, picker } = await openPicker({ ...dates, repeat: { kind: "daily" } });
    press("Clear", picker);
    await waitFor(() => {
      expect(task).toMatchObject(NO_DATES);
    });
  });
});

describe("dates in the list", () => {
  it("clears them from the row", async () => {
    const dates = { startDate: "2031-05-12", dueDate: "2031-05-20" };
    const task = Object.assign(fakeTask("DEV", 1, "Feed the hampter"), dates);
    installFakeApi({ projects: [devidian], members: [jane], tasks: [task] });
    renderApp("/projects/DEV/list");
    fireEvent.click(await screen.findByRole("button", { name: "Clear dates of DEV-1" }, slow));
    await waitFor(() => {
      expect(task).toMatchObject(NO_DATES);
    });
  });
});

describe("date labels", () => {
  it("shows a range as short as it can", () => {
    const label = (dates: object) => rangeLabel({ ...NO_DATES, ...dates }, "2026-12-22");
    expect(label({ startDate: "2026-12-17", dueDate: "2026-12-20" })).toBe("17 – 20 Dec");
    expect(label({ startDate: "2026-12-18", dueDate: "2026-12-22", dueTime: "17:00" })).toBe(
      "18 Dec – Today 17:00",
    );
    const day = { startDate: "2026-12-22", dueDate: "2026-12-22" };
    expect(label(day)).toBe("Today");
    expect(label({ ...day, startTime: "09:00", dueTime: "10:30" })).toBe("Today 09:00 – 10:30");
  });

  it("is overdue as soon as its time has passed", () => {
    expect(dueTone("2026-12-22", "2026-12-22", "12:00", "12:01")).toBe("overdue");
    expect(dueTone("2026-12-22", "2026-12-22", "12:00", "11:59")).toBe("soon");
  });
});
