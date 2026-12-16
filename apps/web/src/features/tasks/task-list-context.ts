import type { Person, Task } from "@devidian/shared";
import { createContext, useContext, type MouseEvent } from "react";
import type { DragAndDrop } from "./use-drag-and-drop.js";
import type { LabelActions } from "./use-labels.js";
import type { SectionActions } from "./use-sections.js";
import type { Selection } from "./use-selection.js";
import type { SubtaskRows } from "./use-subtask-rows.js";
import type { TaskActions } from "./use-task-list.js";

export interface TaskListContextValue {
  projectKey: string;
  people: Person[];
  actions: TaskActions;
  sections: SectionActions;
  labels: LabelActions;
  // Every task's subtasks, by the parent's id.
  subtasks: Map<string, Task[]>;
  findTask: (id: string) => Task | undefined;
  subtaskRows: SubtaskRows;
  drag: DragAndDrop;
  selection: Selection;
  // Every shown task in list order.
  ordered: Task[];
  openNumber: number | undefined;
  onOpen: (task: Task) => void;
}

export const TaskListContext = createContext<TaskListContextValue | null>(null);

// Everything a row or section in the list needs, so it doesn't travel through every prop.
export function useTaskListContext() {
  const value = useContext(TaskListContext);
  if (!value) {
    throw new Error("useTaskListContext needs a TaskListContext provider");
  }
  return value;
}

// Ctrl-click, or Cmd-click on a Mac, picks tasks instead of opening or editing them.
export function withModifier(event: MouseEvent) {
  return event.ctrlKey || event.metaKey;
}

// Dragging a picked task takes all picked tasks along, in list order.
export function draggedTasks(task: Task, { selection, ordered }: TaskListContextValue) {
  if (!selection.has(task.id)) {
    return [task];
  }
  return ordered.filter(({ id }) => selection.has(id));
}
