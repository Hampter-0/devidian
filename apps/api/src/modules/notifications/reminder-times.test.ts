import type { QuietHours, ReminderMoment } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { isQuiet } from "./quiet.js";
import { reminderAt } from "./reminder-times.js";

const amsterdam = { timezone: "Europe/Amsterdam", time: "09:00" };
const due = { dueDate: "2026-12-24", dueTime: "17:00" };

function moment(amount: number, unit: ReminderMoment["unit"], after = false): ReminderMoment {
  return { amount, unit, after, app: true, email: true, push: true };
}

describe("when a reminder comes", () => {
  it.each([
    [moment(1, "weeks"), "2026-12-17T08:00:00.000Z"],
    [moment(1, "days"), "2026-12-23T08:00:00.000Z"],
    [moment(0, "days"), "2026-12-24T08:00:00.000Z"],
    [moment(2, "days", true), "2026-12-26T08:00:00.000Z"],
    [moment(3, "hours"), "2026-12-24T13:00:00.000Z"],
    [moment(0, "hours"), "2026-12-24T16:00:00.000Z"],
  ])("counts %o from the due date", (one, at) => {
    expect(reminderAt(one, due, amsterdam)?.toISOString()).toBe(at);
  });

  it("follows the clock when it changes", () => {
    const at = (dueDate: string) =>
      reminderAt(moment(0, "days"), { dueDate, dueTime: null }, amsterdam)?.toISOString();
    expect(at("2026-03-28")).toBe("2026-03-28T08:00:00.000Z");
    expect(at("2026-03-29")).toBe("2026-03-29T07:00:00.000Z");
    expect(at("2026-10-25")).toBe("2026-10-25T08:00:00.000Z");
  });

  it("has no hours before a task without a time", () => {
    expect(reminderAt(moment(1, "hours"), { ...due, dueTime: null }, amsterdam)).toBeUndefined();
  });
});

describe("do not disturb", () => {
  const quiet: QuietHours = { hours: true, from: "18:00", until: "08:00", daysOff: [5, 6] };
  // A Wednesday and a Saturday.
  const [wednesday, saturday] = ["2026-12-23", "2026-12-26"];

  it.each([
    [quiet, wednesday, "07:59", true],
    [quiet, wednesday, "08:00", false],
    [quiet, wednesday, "17:59", false],
    [quiet, wednesday, "18:00", true],
    [quiet, saturday, "12:00", true],
    [{ ...quiet, hours: false }, wednesday, "23:00", false],
    [{ ...quiet, from: "12:00", until: "13:00" }, wednesday, "12:30", true],
    [{ ...quiet, from: "12:00", until: "13:00" }, wednesday, "20:00", false],
  ])("%o on %s at %s: %s", (hours, day, time, expected) => {
    expect(isQuiet(hours, { day, time })).toBe(expected);
  });
});
