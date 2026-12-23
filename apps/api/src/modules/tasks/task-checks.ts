import type { Task, UpdateTaskInput } from "@devidian/shared";
import type { TaskPlace } from "./task-access.repository.js";
import type { TasksParts } from "./tasks.service.js";

type ChecksParts = Pick<
  TasksParts,
  "tasks" | "assignees" | "sections" | "sprints" | "labels" | "access"
>;

export type InvalidTask =
  "invalid-section" | "invalid-sprint" | "invalid-assignee" | "invalid-label" | "invalid-parent";

// Whether what a task is given belongs to its project.
export function createTaskChecks(parts: ChecksParts) {
  const { tasks, assignees, sections, sprints, labels, access } = parts;

  // New people have to be able to see one of the task's projects; the ones it has may stay.
  async function canBeAssigned(assigneeIds: string[] | undefined, before: Task) {
    const current = before.assignees.map((person) => person.id);
    const added = (assigneeIds ?? []).filter((id) => !current.includes(id));
    if (added.length === 0) {
      return true;
    }
    const lists = await Promise.all((await access.projectIds(before.id)).map(assignees.list));
    const allowed = new Set(lists.flat().map((person) => person.id));
    return added.every((id) => allowed.has(id));
  }

  // No section is always fine; otherwise it has to be one of this project's.
  async function inSection(projectId: string, sectionId: string | null | undefined) {
    if (!sectionId) {
      return true;
    }
    return sections.belongsTo(projectId, sectionId);
  }

  // A completed sprint takes no new tasks; the ones in it can stay.
  async function inSprint(projectId: string, sprintId: string | null | undefined, before?: Task) {
    if (!sprintId || sprintId === before?.sprint?.id) {
      return true;
    }
    return sprints.isOpen(projectId, sprintId);
  }

  async function canMoveUnder(id: string, number: number, parentId: string) {
    const [parent, nestable] = await Promise.all([
      tasks.parentFor(id, parentId),
      tasks.canNest(id, number, parentId),
    ]);
    return parent && nestable;
  }

  async function problemWith(
    { projectId, number }: TaskPlace,
    before: Task,
    input: UpdateTaskInput,
  ): Promise<InvalidTask | undefined> {
    if (!(await inSection(projectId, input.sectionId))) {
      return "invalid-section";
    }
    if (!(await inSprint(projectId, input.sprintId, before))) {
      return "invalid-sprint";
    }
    if (!(await canBeAssigned(input.assigneeIds, before))) {
      return "invalid-assignee";
    }
    if (!(await labels.allBelongTo(projectId, input.labelIds ?? []))) {
      return "invalid-label";
    }
    if (input.parentId && !(await canMoveUnder(projectId, number, input.parentId))) {
      return "invalid-parent";
    }
    return undefined;
  }

  return { inSection, inSprint, problemWith };
}
