import { expect, test } from "vitest";
import { workPlaces } from "./work-places.js";

const id = "0190b6a0-0000-7000-8000-00000000000a";

test("is on the task it opened or changed", () => {
  const task = { id, projectKey: "DEV", number: 1 };
  const place = { place: "project:DEV", at: { task: id, x: 0.3, y: 0.5 }, work: { task: 1 } };
  expect(workPlaces("/api/projects/dev/tasks/1", { task })).toEqual([place]);
  expect(workPlaces("/api/projects/DEV/tasks", task)).toEqual([place]);
  expect(workPlaces("/api/projects/DEV/sections", [])).toEqual([{ place: "project:DEV" }]);
});

test("is on what it drew last, and nowhere in a list of everything", () => {
  const node = { kind: "diagram", diagram: "flow", text: "A > B", color: "default" };
  const nodes = [{ ...node, id: "one", x: 0, y: 1200, parentId: null }];
  const url = `/api/projects/DEV/vault/notes/${id}`;
  const work = { note: id, view: "canvas", drawing: "one" };
  expect(workPlaces(`${url}/canvas`, { canvas: { nodes, edges: [] } })).toEqual([
    { place: `note:${id}`, at: { x: 60, y: 1260 }, work },
    { place: "project:DEV", work },
  ]);
  const looks = { work: { note: id } };
  expect(workPlaces(url, {})).toEqual([
    { place: `note:${id}`, ...looks },
    { place: "project:DEV", ...looks },
  ]);
  expect(workPlaces("/api/projects/DEV/vault/notes", { id })).toEqual(workPlaces(url, {}));
  expect(workPlaces(`/api/vault/notes/${id}/content`, {})).toEqual([
    { place: `note:${id}`, work: { note: id, view: "note" } },
  ]);
  expect(workPlaces("/api/my-tasks?filter=incomplete", [])).toEqual([]);
});
