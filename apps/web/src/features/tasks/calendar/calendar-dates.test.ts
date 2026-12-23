import { describe, expect, it } from "vitest";
import { NO_DATES } from "../dates/date-changes.js";
import { fakeTask } from "../../../testing/fake-tasks.js";
import { movedTo, stretchedTo } from "./calendar-dates.js";
import { daysOfWeek, firstWeekFor, plusMonths } from "./calendar-days.js";
import { laneAfter, placeInWeek } from "./week-layout.js";

const span = { ...NO_DATES, startDate: "2026-12-21", dueDate: "2026-12-23" };
const WEEK = daysOfWeek("2026-12-21", true);

function task(number: number, dates: object) {
  return { ...fakeTask("DEV", number, `Task ${String(number)}`), ...dates };
}

describe("moving a task", () => {
  it("keeps its length, counted from the day it was picked up by", () => {
    expect(movedTo(span, "2026-12-22", "2026-12-31")).toEqual({
      startDate: "2026-12-30",
      dueDate: "2027-01-01",
    });
  });

  it("only moves the dates it has", () => {
    const due = { ...NO_DATES, dueDate: "2026-12-24" };
    expect(movedTo(due, "2026-12-24", "2026-12-20")).toEqual({
      startDate: null,
      dueDate: "2026-12-20",
    });
    expect(movedTo(NO_DATES, "", "2026-12-20")).toEqual({ dueDate: "2026-12-20" });
  });
});

describe("stretching a task", () => {
  it("gives a task of one day a start and an end", () => {
    const due = { ...NO_DATES, dueDate: "2026-12-24" };
    expect(stretchedTo(due, "due", "2026-12-26")).toEqual({
      startDate: "2026-12-24",
      dueDate: "2026-12-26",
    });
    expect(stretchedTo(due, "start", "2026-12-22")).toEqual({
      startDate: "2026-12-22",
      dueDate: "2026-12-24",
    });
  });

  it("stops at the other end", () => {
    expect(stretchedTo(span, "due", "2026-12-01")).toEqual({
      startDate: "2026-12-21",
      dueDate: "2026-12-21",
    });
    expect(stretchedTo(span, "start", "2027-01-05")).toEqual({
      startDate: "2026-12-23",
      dueDate: "2026-12-23",
    });
  });
});

describe("tasks in a week", () => {
  it("puts tasks that share a day under each other", () => {
    const items = placeInWeek(
      [
        task(1, { dueDate: "2026-12-22" }),
        task(2, { startDate: "2026-12-18", dueDate: "2026-12-22" }),
        task(3, { dueDate: "2026-12-24" }),
        task(4, { startDate: "2026-12-26", dueDate: "2026-12-29" }),
        task(5, { dueDate: "2027-01-10" }),
        task(6, {}),
      ],
      WEEK,
    );
    expect(items.map((item) => [item.task.number, item.from, item.to, item.lane])).toEqual([
      [2, 0, 1, 0],
      [1, 1, 1, 1],
      [3, 3, 3, 0],
      [4, 5, 6, 0],
    ]);
    expect(items[0]).toMatchObject({ before: true, after: false });
    expect(items[3]).toMatchObject({ before: false, after: true });
    expect([laneAfter(items, 1), laneAfter(items, 2)]).toEqual([2, 0]);
  });

  it("sorts the tasks of a day by time", () => {
    const at = (number: number, dueTime: string | null) =>
      task(number, { dueDate: "2026-12-22", dueTime });
    const items = placeInWeek([at(1, "14:00"), at(2, "09:00"), at(3, null)], WEEK);
    expect(items.map((item) => item.task.number)).toEqual([3, 2, 1]);
  });

  it("leaves out what falls in a hidden weekend", () => {
    const days = daysOfWeek("2026-12-21", false);
    expect(days).toHaveLength(5);
    expect(placeInWeek([task(1, { dueDate: "2026-12-26" })], days)).toEqual([]);
  });
});

describe("the months", () => {
  it("steps over short months and years", () => {
    expect(plusMonths("2027-01-01", 1)).toBe("2027-02-01");
    expect(plusMonths("2027-01-01", -1)).toBe("2026-12-01");
    expect(plusMonths("2027-03-01", -1)).toBe("2027-02-01");
  });

  it("shows the week before today, unless that is last month's", () => {
    expect(firstWeekFor("2026-12-23")).toBe("2026-12-14");
    expect(firstWeekFor("2027-01-02")).toBe("2026-12-28");
  });
});
