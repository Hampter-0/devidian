import type { Label, Task, TaskFilter, UpdateTaskInput } from "@devidian/shared";
import { withLabel } from "./use-labels.js";

export function withReplaced(tasks: Task[], updated: Task) {
  return tasks.map((task) => {
    if (task.id === updated.id) {
      return updated;
    }
    return task;
  });
}

export function withoutSection(tasks: Task[], sectionId: string) {
  return tasks.map((task) => {
    if (task.sectionId !== sectionId) {
      return task;
    }
    return { ...task, sectionId: null };
  });
}

// Keeps the labels on tasks in step with a label that was renamed, recoloured or removed.
export function withChangedLabel(tasks: Task[], label: Label | null, id: string) {
  return tasks.map((task) => {
    if (!task.labels.some((item) => item.id === id)) {
      return task;
    }
    if (!label) {
      return { ...task, labels: task.labels.filter((item) => item.id !== id) };
    }
    return { ...task, labels: withLabel(task.labels, label) };
  });
}

// What a change looks like before the server answers; assignees wait for it.
export function preview(changes: UpdateTaskInput, labels: Label[]): Partial<Task> {
  const { labelIds, assigneeIds: _assignees, ...fields } = changes;
  if (!labelIds) {
    return fields;
  }
  return { ...fields, labels: labels.filter((label) => labelIds.includes(label.id)) };
}

// Shown at once, so "Completed on" filters and sorts it right away.
export function completedNow(completed: boolean) {
  if (!completed) {
    return null;
  }
  return new Date().toISOString();
}

// The server answers with the task's place in its project; My tasks keeps its own.
export function keepPlace(saved: Task, shown: Task, other: boolean) {
  if (!other) {
    return saved;
  }
  return { ...saved, sectionId: shown.sectionId, position: shown.position };
}

// Ticking off an approval approves it; opening it again asks anew.
export function completion(task: Task): Pick<UpdateTaskInput, "completed" | "approval"> {
  const completed = !task.completed;
  if (task.type !== "approval") {
    return { completed };
  }
  if (completed) {
    return { completed, approval: "approved" };
  }
  return { completed, approval: "pending" };
}

// Loaded again; what was completed here stays in a view of open tasks until you leave it.
export function withStillShown(current: Task[], loaded: Task[], show: TaskFilter) {
  if (show !== "incomplete") {
    return loaded;
  }
  const ids = new Set(loaded.map(({ id }) => id));
  return [...loaded, ...current.filter(({ id, completed }) => completed && !ids.has(id))];
}
