import { describe, expect, it } from "vitest";
import { fakeMessage, fakeRoom } from "../../testing/fake-chat.js";
import { dayLabel, groupMessages } from "./message-groups.js";

const jane = { id: "jane", name: "Jane Doe", image: null };
const john = { id: "john", name: "John Doe", image: null };
const room = fakeRoom("Hampter cage");

const at = (time: string, author = john) =>
  fakeMessage(room, author, time, { createdAt: new Date(`2026-03-${time}:00`).toISOString() });

describe("messages under each other", () => {
  it("start on their day and go on from the same writer", () => {
    const list = [
      at("02T23:58"),
      at("03T00:01"),
      at("03T00:03"),
      at("03T00:04", jane),
      at("03T00:20", jane),
    ];
    expect(groupMessages(list, "jane").map(({ day, follows }) => [day, follows])).toEqual([
      ["2026-03-02", false],
      ["2026-03-03", false],
      [undefined, true],
      [undefined, false],
      [undefined, false],
    ]);
  });

  it("say where the new ones of others start", () => {
    const list = [at("03T09:00"), at("03T09:01", jane), at("03T09:02"), at("03T09:03")];
    const [first, own, next, last] = list.map(({ createdAt }) => createdAt);
    const newOnes = (readAt = "", until?: string) =>
      groupMessages(list, "jane", { readAt, until }).map(({ isFirstNew }) => isFirstNew);
    expect(newOnes(first)).toEqual([false, false, true, false]);
    expect(newOnes(first, own)).toEqual([false, false, false, false]);
    expect(newOnes(next, last)).toEqual([false, false, false, true]);
    expect(newOnes(last)).toEqual([false, false, false, false]);
  });

  it.each([
    ["2026-03-03", "Today"],
    ["2026-03-02", "Yesterday"],
    ["2026-02-27", "Friday 27 February"],
    ["2025-12-31", "31 December 2025"],
  ])("name %s", (day, label) => {
    expect(dayLabel(day, "2026-03-03")).toBe(label);
  });
});
