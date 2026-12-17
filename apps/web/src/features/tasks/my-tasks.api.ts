import {
  myTasksSchema,
  type MoveTaskInput,
  type PlaceTaskInput,
  type TaskFilter,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function listMyTasks(filter: TaskFilter) {
  const response = await apiFetch(`/api/my-tasks?filter=${filter}`);
  return myTasksSchema.parse(await response.json());
}

// Moves a task from another project within My tasks; the project itself stays as it is.
// Moves a task and its subtasks to another project, or back to only you.
export async function moveTaskToProject(taskId: string, input: MoveTaskInput) {
  await apiFetch(`/api/my-tasks/projects/${taskId}`, "PUT", input);
}

export async function placeTask(taskId: string, place: PlaceTaskInput) {
  await apiFetch(`/api/my-tasks/places/${taskId}`, "PUT", place);
}
