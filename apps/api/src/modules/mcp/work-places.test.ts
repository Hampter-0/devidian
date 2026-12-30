import { expect, test } from "vitest";
import { createWorkPlaces } from "./work-places.js";

const id = "0190b6a0-0000-7000-8000-00000000000a";
const workPlaces = createWorkPlaces();

test("is on the task it opened or changed", () => {
  const task = { id, projectKey: "DEV", number: 1 };
  const place = {
    place: "project:DEV",
    at: { task: id, part: "title", x: 0.3, y: 0.5 },
    work: { task: 1 },
  };
  expect(workPlaces("/api/projects/dev/tasks/1", { task })).toEqual([place]);
  expect(workPlaces("/api/projects/DEV/tasks", task)).toEqual([place]);
  expect(workPlaces("/api/projects/DEV/sections", [])).toEqual([{ place: "project:DEV" }]);
});

test("is on the part of the task it changed", () => {
  const seen = createWorkPlaces();
  const task = { id, projectKey: "DEV", number: 1 };
  const url = "/api/projects/DEV/tasks/1";
  const partOf = (path: string, answer: unknown, sent?: object) =>
    seen(path, answer, sent)[0]?.at?.part;
  expect(partOf(`/api/tasks/${id}/comments`, {})).toBeUndefined();
  expect(partOf(url, task, { dueDate: "2027-01-08" })).toBe("due date");
  expect(partOf(url, task, { sectionId: null, priority: "high" })).toBe("priority");
  expect(partOf(`${url}/fields/${id}`, task, { value: 3 })).toBe("projects");
  expect(partOf(`/api/tasks/${id}/comments`, {}, { text: "Done" })).toBe("comment");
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

test("is on the sticky note it added last", () => {
  const color = { id: "yellow", color: "#ffe27a", name: "" };
  const note = { id, text: "Hay", color: color.id, x: 100, y: 200, z: 1, author: null, task: null };
  const url = `/api/projects/dev/stickies/boards/${id}`;
  const board = { id, notes: [note] };
  const work = { board: id, sticky: id };
  expect(workPlaces(`${url}/changes`, board, { notes: [{ id, text: "Hay" }] })).toEqual([
    { place: `board:DEV:${id}`, at: { x: 190, y: 320 }, work },
    { place: "project:DEV", work },
  ]);
  const looks = { board: id };
  expect(workPlaces(url, board).map((place) => place.work)).toEqual([looks, looks]);
});
