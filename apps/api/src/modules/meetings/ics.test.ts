import type { Repeat } from "@devidian/shared";
import { firstRepeat } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { feedIcs, inviteIcs, ruleOf, type IcsMeeting } from "./ics.js";
import { timezoneLines } from "./ics-timezone.js";
import { endOf, occurrencesOf } from "./occurrences.js";

const NOW = new Date("2026-12-24T12:00:00Z");
const standup: IcsMeeting = {
  id: "a1",
  title: "Standup; quick, please",
  description: "Line one\nLine two",
  location: "Cage 1",
  startDate: "2026-10-23",
  startTime: "11:00",
  minutes: 15,
  timezone: "Europe/Amsterdam",
  repeat: { kind: "weekly", days: [0, 1, 2, 3, 4] },
  untilDate: null,
  changes: [],
  sequence: 2,
  updatedAt: NOW,
  url: "https://example.com/projects/DEV/planning",
};

const party = {
  organizer: { name: "Hampter", email: "noreply@example.com" },
  attendee: { name: 'Jane "J" Doe', email: "jane.doe@example.com" },
};
const linesOf = (ics: string) => ics.replace(/\r\n /g, "").split("\r\n");

describe("the times of a meeting", () => {
  it("stay the same on the clock when that changes", () => {
    const times = occurrencesOf(standup, "2026-10-22", "2026-10-27");
    expect(times.map(({ startsAt }) => startsAt)).toEqual([
      "2026-10-23T09:00:00.000Z",
      "2026-10-26T10:00:00.000Z",
      "2026-10-27T10:00:00.000Z",
    ]);
    expect(times[0]?.endsAt).toBe("2026-10-23T09:15:00.000Z");
  });

  it("leave out what is called off and follow what moved", () => {
    const changes = [
      { day: "2026-10-26", date: null, time: null },
      { day: "2026-10-27", date: "2026-10-29", time: "15:00" },
      { day: "2026-10-28", date: "2026-11-05", time: "09:00" },
    ];
    const times = occurrencesOf({ ...standup, changes }, "2026-10-26", "2026-10-30");
    expect(times.map(({ day, startsAt }) => [day, startsAt.slice(0, 16)])).toEqual([
      ["2026-10-27", "2026-10-29T14:00"],
      ["2026-10-29", "2026-10-29T10:00"],
      ["2026-10-30", "2026-10-30T10:00"],
    ]);
    const later = occurrencesOf({ ...standup, changes }, "2026-11-05", "2026-11-05");
    expect(later.map(({ day }) => day)).toEqual(["2026-11-05", "2026-10-28"]);
  });

  it("know when it is over", () => {
    expect(endOf(standup)).toBeUndefined();
    expect(endOf({ ...standup, untilDate: "2026-10-25" })?.toISOString()).toBe(
      "2026-10-23T09:15:00.000Z",
    );
    expect(endOf({ ...standup, repeat: null })?.toISOString()).toBe("2026-10-23T09:15:00.000Z");
  });

  it("start on a day that fits", () => {
    expect(firstRepeat(standup.repeat, "2026-12-26")).toBe("2026-12-28");
    expect(firstRepeat(standup.repeat, "2026-12-28")).toBe("2026-12-28");
    const weeks: Repeat = { kind: "custom", unit: "week", every: 2, days: [0] };
    expect(firstRepeat(weeks, "2026-12-28")).toBe("2026-12-28");
    expect(firstRepeat({ kind: "monthly", week: "last", weekday: 4 }, "2026-12-01")).toBe(
      "2026-12-25",
    );
  });
});

describe("a calendar file", () => {
  it("has the rule, the exceptions and who it is for", () => {
    const changes = [
      { day: "2026-10-26", date: null, time: null },
      { day: "2026-10-27", date: "2026-10-28", time: "15:00" },
    ];
    const meeting = { ...standup, changes, untilDate: "2026-12-31" };
    const lines = linesOf(inviteIcs("REQUEST", meeting, party, NOW));
    expect(lines).toContain("METHOD:REQUEST");
    expect(lines).toContain("UID:a1@devidian");
    expect(lines).toContain("SEQUENCE:2");
    expect(lines).toContain("SUMMARY:Standup\\; quick\\, please");
    expect(lines).toContain("DTSTART;TZID=Europe/Amsterdam:20261023T110000");
    expect(lines).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=20261231T225900Z");
    expect(lines).toContain("EXDATE;TZID=Europe/Amsterdam:20261026T110000");
    expect(lines).toContain("RECURRENCE-ID;TZID=Europe/Amsterdam:20261027T110000");
    expect(lines).toContain("DTSTART;TZID=Europe/Amsterdam:20261028T150000");
    expect(lines.filter((line) => line === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines.some((line) => line.startsWith("ATTENDEE;CN=\"Jane 'J' Doe\""))).toBe(true);
    expect(linesOf(inviteIcs("CANCEL", standup, party, NOW))).toContain("STATUS:CANCELLED");
  });

  it("folds long lines without cutting a character in two", () => {
    const title = "🐹".repeat(60);
    const ics = inviteIcs("REQUEST", { ...standup, title }, party, NOW);
    expect(Math.max(...ics.split("\r\n").map((line) => Buffer.byteLength(line)))).toBeLessThan(76);
    expect(linesOf(ics)).toContain(`SUMMARY:${title}`);
  });

  it("writes every kind of repeating", () => {
    const rules: [Repeat, string][] = [
      [{ kind: "daily" }, "FREQ=DAILY"],
      [{ kind: "monthly", day: "last" }, "FREQ=MONTHLY;BYMONTHDAY=-1"],
      [{ kind: "monthly", week: 2, weekday: 1 }, "FREQ=MONTHLY;BYDAY=2TU"],
      [{ kind: "yearly" }, "FREQ=YEARLY"],
      [
        { kind: "custom", unit: "week", every: 2, days: [0, 3] },
        "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;WKST=MO",
      ],
      [{ kind: "custom", unit: "month", every: 3, day: 5 }, "FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=5"],
    ];
    expect(rules.map(([repeat]) => ruleOf(repeat))).toEqual(rules.map(([, rule]) => rule));
  });

  it("says when the clock changes", () => {
    const lines = timezoneLines("Europe/Amsterdam", "2026-10-23", NOW);
    const at = lines.indexOf("DTSTART:20261025T030000");
    expect(lines.slice(at - 1, at + 4)).toEqual([
      "BEGIN:STANDARD",
      "DTSTART:20261025T030000",
      "TZOFFSETFROM:+0200",
      "TZOFFSETTO:+0100",
      "END:STANDARD",
    ]);
    expect(lines).toContain("DTSTART:20270328T020000");
    expect(timezoneLines("Asia/Kolkata", "2026-10-23", NOW)).toContain("TZOFFSETTO:+0530");
  });

  it("puts tasks on their day", () => {
    const task = {
      id: "t1",
      title: "Buy hay",
      dueDate: "2026-12-28",
      updatedAt: NOW,
      url: "https://example.com/tasks/DEV-1",
    };
    const lines = linesOf(feedIcs("Hampter", [standup], [task], NOW));
    expect(lines).toContain("DTSTART;VALUE=DATE:20261228");
    expect(lines.filter((line) => line === "BEGIN:VTIMEZONE")).toHaveLength(1);
  });
});
