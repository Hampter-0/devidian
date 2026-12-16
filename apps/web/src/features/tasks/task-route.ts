import { taskFilterSchema } from "@devidian/shared";
import { z } from "zod";
import { listLabels } from "./labels.api.js";
import { listSections } from "./sections.api.js";
import { listAssignees, listTasks } from "./tasks.api.js";

// The list and the board read the same search params and load the same data.
export const taskViewSearch = z.object({
  show: taskFilterSchema.default("all"),
  task: z.coerce.number().int().positive().optional().catch(undefined),
  // Label ids; a task shows when it has any of them.
  labels: z.array(z.string()).optional().catch(undefined),
});

// No picked labels leaves the param out of the address.
export function labelSearch(ids: string[]) {
  if (ids.length === 0) {
    return undefined;
  }
  return ids;
}

export async function loadTaskView(projectKey: string, show: z.infer<typeof taskFilterSchema>) {
  const [tasks, sections, labels, people] = await Promise.all([
    listTasks(projectKey, show),
    listSections(projectKey),
    listLabels(projectKey),
    listAssignees(projectKey),
  ]);
  return { tasks, sections, labels, people };
}
