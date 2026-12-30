import type { LiveVisitor } from "@devidian/shared";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createAssistantsAtWork } from "./assistants-at-work.js";

const place = "project:HAM";
const at = { task: "one", x: 0.3, y: 0.5 };
const assistant: LiveVisitor = {
  id: "assistant:1",
  person: { id: "jane", name: "Jane Doe", image: null },
  assistant: { name: "Hampter bot", logo: null },
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("stays for a while after the last thing it did", () => {
  const moved = vi.fn();
  const assistants = createAssistantsAtWork(moved);
  assistants.work({ ...assistant, at }, place);
  vi.advanceTimersByTime(20_000);
  assistants.work(assistant, place);
  expect(moved).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(20_000);
  expect(assistants.at(place)).toEqual([{ ...assistant, at }]);
  vi.advanceTimersByTime(10_000);
  expect(assistants.at(place)).toEqual([]);
  expect(moved).toHaveBeenCalledTimes(2);
});

test("tells about it when it moves", () => {
  const moved = vi.fn();
  const assistants = createAssistantsAtWork(moved);
  assistants.work(assistant, place);
  assistants.work({ ...assistant, at }, place);
  expect(moved).toHaveBeenCalledTimes(2);
  expect(assistants.at("project:DEV")).toEqual([]);
});
