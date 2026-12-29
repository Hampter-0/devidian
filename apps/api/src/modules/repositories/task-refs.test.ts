import { expect, it } from "vitest";
import { taskNumbersIn } from "./task-refs.js";

it("finds tasks in names of branches and titles", () => {
  expect(taskNumbersIn("DEV", "feat/dev-42-login", "Fix DEV-7 and DEV-42")).toEqual([42, 7]);
});

it("doesn't take other projects or longer words for one", () => {
  expect(taskNumbersIn("DEV", "webdev-42", "DEV-42nd", "DEVOPS-3", "dev-")).toEqual([]);
});
