import { taskFilterSchema } from "@devidian/shared";
import { z } from "zod";
import { listSections } from "./sections.api.js";
import { listAssignees, listTasks } from "./tasks.api.js";

// The list and the board read the same search params and load the same data.
export const taskViewSearch = z.object({
  show: taskFilterSchema.default("all"),
  task: z.coerce.number().int().positive().optional().catch(undefined),
});

export async function loadTaskView(projectKey: string, show: z.infer<typeof taskFilterSchema>) {
  const [tasks, sections, people] = await Promise.all([
    listTasks(projectKey, show),
    listSections(projectKey),
    listAssignees(projectKey),
  ]);
  return { tasks, sections, people };
}
