import { DUPLICATE_PARTS, SECTION_NAME_MAX, type Section } from "@devidian/shared";
import { createSection } from "./sections.api.js";
import { duplicateTask, putInProject } from "./task-extras.api.js";
import { updateTask } from "./tasks.api.js";
import type { TaskListState } from "./use-task-list.js";

// The copies belong in the new section only, not in every project the tasks are in.
const INCLUDE = DUPLICATE_PARTS.filter((part) => part !== "parent" && part !== "projects");

// Copies a section with its tasks to the given place.
export function copySection(
  projectKey: string,
  list: TaskListState,
  section: Section,
  position: number,
) {
  const tasks = list.tasks
    .filter((task) => task.sectionId === section.id && !task.parentId)
    .sort((a, b) => a.position - b.position);
  return list.attempt(async () => {
    const name = `Duplicate of ${section.name}`.slice(0, SECTION_NAME_MAX);
    const made = await createSection(projectKey, name, position);
    list.sections.insert(made);
    for (const task of tasks) {
      const copy = await duplicateTask(task.id, { title: task.title, include: INCLUDE });
      const place = { sectionId: made.id, position: task.position };
      if (copy.projectKey === projectKey) {
        await updateTask(projectKey, copy.number, place);
        continue;
      }
      await putInProject(copy.id, projectKey, place);
    }
    await list.refresh(true);
  });
}
