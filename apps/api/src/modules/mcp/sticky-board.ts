import {
  isInSection,
  stickyBoardSchema,
  stickyBoardsSchema,
  taskRef,
  type StickyBoard,
  type StickyColor,
} from "@devidian/shared";
import { z } from "zod";
import type { ApiClient } from "./api-client.js";
import { findByName } from "./find-by-name.js";
import { leaveOutEmpty } from "./leave-out-empty.js";
import { projectUrl } from "./project-details.js";
import { ToolProblem } from "./tool-problem.js";

export const boardInput = z
  .string()
  .min(1)
  .describe("The name of the board, its id, or a link to it");

export const stickiesUrl = (project: string) => `${projectUrl(project)}/stickies`;

export const boardLink = (appUrl: string, project: string, id: string) =>
  `${appUrl}/projects/${project.toUpperCase()}/stickies?board=${id}`;

// A colour without a meaning goes by its id, such as "yellow".
const named = (colors: StickyColor[]) =>
  colors.map((color) => ({ id: color.id, name: color.name || color.id }));

export const colorNames = (colors: StickyColor[]) => named(colors).map(({ name }) => name);

export const colorId = (colors: StickyColor[], wanted: string) =>
  findByName(named(colors), wanted, "colour").id;

export async function openBoard(api: ApiClient, project: string, wanted: string) {
  const url = stickiesUrl(project);
  const { boards } = await api.get(stickyBoardsSchema, url);
  const linked = /[?&]board=([0-9a-f-]{36})/.exec(wanted)?.[1];
  const { id } = findByName(boards, linked ?? wanted, "board");
  const boardUrl = `${url}/boards/${id}`;
  return { boardUrl, board: await api.get(stickyBoardSchema, boardUrl) };
}

export function noteOn(board: StickyBoard, id: string) {
  const note = board.notes.find((one) => one.id === id);
  if (!note) {
    throw new ToolProblem("That note isn't on this board. get_sticky_board lists them.");
  }
  return note;
}

function shownNote(board: StickyBoard, { id, text, color, author, task }: StickyBoard["notes"][0]) {
  return leaveOutEmpty({
    note: id,
    text,
    color: named(board.colors).find((one) => one.id === color)?.name,
    author: author?.name,
    task: task && taskRef(task.projectKey, task.number),
  });
}

// From left to right and from top to bottom, as people read it.
export function shownBoard(board: StickyBoard, url: string) {
  const notes = [...board.notes].sort((one, other) => one.y - other.y || one.x - other.x);
  const sections = board.sections.map((section) => ({
    name: section.name,
    notes: notes.filter((note) => isInSection(note, section)).map((note) => shownNote(board, note)),
  }));
  const loose = notes.filter((note) => !board.sections.some((one) => isInSection(note, one)));
  return {
    board: board.id,
    name: board.name,
    url,
    colors: colorNames(board.colors),
    sections,
    notesOutsideSections: loose.map((note) => shownNote(board, note)),
  };
}
