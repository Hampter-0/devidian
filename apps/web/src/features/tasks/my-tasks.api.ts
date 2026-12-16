import { myTasksSchema, type PlaceTaskInput, type TaskFilter } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function listMyTasks(filter: TaskFilter) {
  const response = await apiFetch(`/api/my-tasks?filter=${filter}`);
  return myTasksSchema.parse(await response.json());
}

// Moves a task from another project within My tasks; the project itself stays as it is.
export async function placeTask(taskId: string, place: PlaceTaskInput) {
  await apiFetch(`/api/my-tasks/places/${taskId}`, "PUT", place);
}
