import {
  memberSchema,
  storySchema,
  taskLinkSchema,
  taskPageSchema,
  taskSchema,
  type DependencyInput,
  type DuplicateTaskInput,
  type EditCommentInput,
  type NewCommentInput,
  type PlaceTaskInput,
  taskStickySchema,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const path = (taskId: string) => `/api/tasks/${taskId}`;

export async function getTaskPage(projectKey: string, number: number) {
  const url = `/api/projects/${encodeURIComponent(projectKey)}/tasks/${String(number)}`;
  const response = await apiFetch(url);
  return taskPageSchema.parse(await response.json());
}

// Adds a task to a project, or moves it to another place in one it is already in.
export async function putInProject(
  taskId: string,
  projectKey: string,
  place: Partial<PlaceTaskInput> = {},
) {
  await apiFetch(`${path(taskId)}/projects/${encodeURIComponent(projectKey)}`, "PUT", place);
}

export async function takeFromProject(taskId: string, projectKey: string) {
  await apiFetch(`${path(taskId)}/projects/${encodeURIComponent(projectKey)}`, "DELETE");
}

function onOrOff(on: boolean) {
  if (on) {
    return "PUT";
  }
  return "DELETE";
}

export async function setLike(taskId: string, on: boolean) {
  await apiFetch(`${path(taskId)}/like`, onOrOff(on));
}

export async function setCollaborator(taskId: string, userId: string, on: boolean) {
  await apiFetch(`${path(taskId)}/collaborators/${userId}`, onOrOff(on));
}

export async function addDependency(taskId: string, input: DependencyInput) {
  await apiFetch(`${path(taskId)}/dependencies`, "POST", input);
}

export async function removeDependency(taskId: string, input: DependencyInput) {
  await apiFetch(`${path(taskId)}/dependencies/remove`, "POST", input);
}

export async function searchTasks(query: string, exceptId: string) {
  const params = new URLSearchParams({ q: query, except: exceptId });
  const response = await apiFetch(`/api/tasks/search?${params.toString()}`);
  return z.array(taskLinkSchema).parse(await response.json());
}

export async function duplicateTask(taskId: string, input: DuplicateTaskInput) {
  const response = await apiFetch(`${path(taskId)}/duplicate`, "POST", input);
  return taskSchema.parse(await response.json());
}

export async function mergeTask(taskId: string, intoId: string) {
  await apiFetch(`${path(taskId)}/merge`, "POST", { intoId });
}

export async function listStories(taskId: string) {
  const response = await apiFetch(`${path(taskId)}/stories`);
  return z.array(storySchema).parse(await response.json());
}

export async function addComment(taskId: string, input: NewCommentInput) {
  await apiFetch(`${path(taskId)}/comments`, "POST", input);
}

export async function editComment(storyId: string, input: EditCommentInput) {
  await apiFetch(`/api/comments/${storyId}`, "PATCH", input);
}

export async function deleteComment(storyId: string) {
  await apiFetch(`/api/comments/${storyId}`, "DELETE");
}

export async function pinComment(storyId: string, pinned: boolean) {
  await apiFetch(`/api/comments/${storyId}/pin`, "PUT", { pinned });
}

export async function reactToComment(storyId: string, emoji: string, on: boolean) {
  await apiFetch(`/api/comments/${storyId}/reactions`, "PUT", { emoji, on });
}

const colleagueSchema = memberSchema.pick({ id: true, name: true, email: true, image: true });

export type Colleague = z.infer<typeof colleagueSchema>;

// Everyone in the workspace, to share a task with.
export async function listPeople() {
  const response = await apiFetch("/api/members");
  return z.array(colleagueSchema).parse(await response.json());
}

const fromStickySchema = z.object({ sticky: taskStickySchema.nullable() });

// The sticky note a task was made from, if any.
export async function getTaskSticky(taskId: string) {
  const response = await apiFetch(`${path(taskId)}/sticky`);
  return fromStickySchema.parse(await response.json()).sticky;
}
