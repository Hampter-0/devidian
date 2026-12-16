import { task, user } from "@devidian/db";
import type { Person, Task } from "@devidian/shared";

export const taskColumns = {
  id: task.id,
  number: task.number,
  title: task.title,
  description: task.description,
  completedAt: task.completedAt,
  dueDate: task.dueDate,
  createdAt: task.createdAt,
  assigneeId: user.id,
  assigneeName: user.name,
  assigneeImage: user.image,
};

export interface TaskRow {
  id: string;
  number: number;
  title: string;
  description: string;
  completedAt: Date | null;
  dueDate: string | null;
  createdAt: Date;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeImage: string | null;
}

function toAssignee(row: TaskRow): Person | null {
  if (row.assigneeId === null) {
    return null;
  }
  return { id: row.assigneeId, name: row.assigneeName ?? "", image: row.assigneeImage };
}

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    description: row.description,
    completed: row.completedAt !== null,
    assignee: toAssignee(row),
    dueDate: row.dueDate,
    createdAt: row.createdAt.toISOString(),
  };
}
