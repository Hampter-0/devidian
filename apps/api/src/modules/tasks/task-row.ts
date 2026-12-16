import { project, task } from "@devidian/db";
import type { Label, Person, Task, TaskPriority } from "@devidian/shared";

export const taskColumns = {
  id: task.id,
  projectKey: project.key,
  number: task.number,
  sectionId: task.sectionId,
  parentId: task.parentId,
  position: task.position,
  title: task.title,
  description: task.description,
  completedAt: task.completedAt,
  dueDate: task.dueDate,
  priority: task.priority,
  estimate: task.estimate,
  createdAt: task.createdAt,
};

export interface TaskRow {
  id: string;
  projectKey: string;
  number: number;
  sectionId: string | null;
  parentId: string | null;
  position: number;
  title: string;
  description: string;
  completedAt: Date | null;
  dueDate: string | null;
  priority: TaskPriority;
  estimate: number | null;
  createdAt: Date;
}

export function toTask(row: TaskRow, assignees: Person[], labels: Label[]): Task {
  return {
    id: row.id,
    projectKey: row.projectKey,
    number: row.number,
    sectionId: row.sectionId,
    parentId: row.parentId,
    position: row.position,
    title: row.title,
    description: row.description,
    completed: row.completedAt !== null,
    assignees,
    labels,
    dueDate: row.dueDate,
    priority: row.priority,
    estimate: row.estimate,
    createdAt: row.createdAt.toISOString(),
  };
}
