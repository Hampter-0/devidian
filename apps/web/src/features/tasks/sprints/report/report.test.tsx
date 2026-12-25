import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../../testing/fake-api.js";
import { fakeProject } from "../../../../testing/fake-projects.js";
import { fakeSprint } from "../../../../testing/fake-sprints.js";
import { fakeTask } from "../../../../testing/fake-tasks.js";
import { burndownOf, ticksFor, unitOf, velocityOf } from "./sprint-figures.js";

const TODAY = "2026-12-23";
const active = fakeSprint("DEV", "Sprint 3", {
  state: "active",
  startDate: "2026-12-21",
  endDate: "2026-12-24",
  planned: { tasks: 3, points: 10 },
});
const past = fakeSprint("DEV", "Sprint 2", {
  state: "completed",
  startDate: "2026-12-07",
  endDate: "2026-12-10",
  completedAt: "2026-12-10T16:00:00.000Z",
  planned: { tasks: 2, points: 8 },
});
const old = fakeSprint("DEV", "Sprint 1", {
  state: "completed",
  completedAt: "2026-12-01T16:00:00.000Z",
});

function task(number: number, sprint: typeof active, estimate: number | null, doneOn?: string) {
  const completedAt = (doneOn && `${doneOn}T12:00:00.000Z`) ?? null;
  const base = fakeTask("DEV", number, `Task ${String(number)}`);
  return { ...base, sprint, estimate, completed: completedAt !== null, completedAt };
}

const tasks = [
  task(1, active, 5, "2026-12-21"),
  task(2, active, 3, "2026-12-23"),
  task(3, active, 2),
  task(4, past, 5, "2026-12-08"),
  task(5, old, 3, "2026-11-30"),
];
const sprints = [active, past, old];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the figures of a sprint", () => {
  it("count what is left at the end of every day until today", () => {
    const burndown = burndownOf(tasks, active, "points", TODAY);
    expect(burndown?.points.map(({ left }) => left)).toEqual([10, 5, 5, 2, undefined]);
    expect(burndown?.points.map(({ ideal }) => ideal)).toEqual([10, 7.5, 5, 2.5, 0]);
  });

  it("start a completed sprint with what was planned", () => {
    const burndown = burndownOf(tasks, past, "points", TODAY);
    expect(burndown?.points.map(({ left }) => left)).toEqual([8, 8, 3, 3, 3]);
    expect(burndownOf(tasks, old, "points", TODAY)).toBeUndefined();
  });

  it("list completed sprints from old to new, in tasks when nothing has points", () => {
    expect(velocityOf(tasks, sprints, "points")).toMatchObject([
      { name: "Sprint 1", done: 3, planned: null },
      { name: "Sprint 2", done: 5, planned: 8 },
    ]);
    expect(unitOf(tasks, sprints)).toBe("points");
    const plain = tasks.map((one) => ({ ...one, estimate: null }));
    expect(unitOf(plain, [old])).toBe("tasks");
  });

  it("have round numbers on the side", () => {
    expect(ticksFor(10)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(ticksFor(3)).toEqual([0, 1, 2, 3]);
    expect(ticksFor(0)).toEqual([0, 1]);
  });
});

describe("the sprint report", () => {
  it("shows the burndown and velocity, also as tables", async () => {
    installFakeApi({
      projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
      tasks,
      sprints,
    });
    renderApp("/projects/DEV/sprints?view=report");
    const chart = { name: "Burndown: 2 of 10 points left" };
    expect(await screen.findByRole("img", chart, slow)).toBeDefined();
    expect(screen.getByRole("img", { name: "Velocity: 4 points a sprint on average" }));
    const velocity = within(screen.getByRole("region", { name: "Velocity" }));
    expect(velocity.getAllByRole("row").map((row) => row.textContent)).toEqual([
      "SprintPlannedDone",
      "Sprint 1–3",
      "Sprint 285",
    ]);
    fireEvent.change(screen.getByLabelText("Sprint"), { target: { value: past.id } });
    expect(screen.getByRole("img", { name: "Burndown: 3 of 8 points left" })).toBeDefined();
  });

  it("explains itself when no sprint has started", async () => {
    installFakeApi({ projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })] });
    renderApp("/projects/DEV/sprints?view=report");
    expect(await screen.findByText("Nothing to report yet", {}, slow)).toBeDefined();
  });
});
