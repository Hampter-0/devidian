import {
  stickyBoardSchema,
  stickyBoardsSchema,
  type CreateStickyBoardInput,
  type MakeStickyTasksInput,
  type StickyColor,
  type UpdateStickyBoardInput,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";
import type { BoardChanges } from "./board/board-changes.js";

const path = (projectKey: string) => `/api/projects/${encodeURIComponent(projectKey)}/stickies`;
const boardPath = (projectKey: string, id: string) =>
  `${path(projectKey)}/boards/${encodeURIComponent(id)}`;

async function readBoard(response: Promise<Response>) {
  return stickyBoardSchema.parse(await (await response).json());
}

export async function listBoards(projectKey: string) {
  return stickyBoardsSchema.parse(await (await apiFetch(path(projectKey))).json());
}

export function getBoard(projectKey: string, id: string) {
  return readBoard(apiFetch(boardPath(projectKey, id)));
}

export function createBoard(projectKey: string, input: CreateStickyBoardInput) {
  return readBoard(apiFetch(`${path(projectKey)}/boards`, "POST", input));
}

export function updateBoard(projectKey: string, id: string, changes: UpdateStickyBoardInput) {
  return readBoard(apiFetch(boardPath(projectKey, id), "PATCH", changes));
}

export async function deleteBoard(projectKey: string, id: string) {
  await apiFetch(boardPath(projectKey, id), "DELETE");
}

export function changeBoard(projectKey: string, id: string, changes: BoardChanges) {
  return readBoard(apiFetch(`${boardPath(projectKey, id)}/changes`, "POST", changes));
}

export function makeTasks(projectKey: string, id: string, input: MakeStickyTasksInput) {
  return readBoard(apiFetch(`${boardPath(projectKey, id)}/tasks`, "POST", input));
}

export async function setColors(projectKey: string, colors: StickyColor[]) {
  await apiFetch(`${path(projectKey)}/colors`, "PUT", colors);
}
