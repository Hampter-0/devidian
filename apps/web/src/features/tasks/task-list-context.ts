import type { Field, Label, Person, Task } from "@devidian/shared";
import { createContext, useContext, type DragEvent, type MouseEvent } from "react";
import { dropZone, inLowerHalf, type DragAndDrop, type DropSpot } from "./use-drag-and-drop.js";
import type { LabelActions } from "./use-labels.js";
import type { SectionActions } from "./use-sections.js";
import type { Selection } from "./use-selection.js";
import type { SubtaskRows } from "./use-subtask-rows.js";
import type { FieldDialog } from "./fields/use-field-dialog.js";
import type { FieldActions } from "./fields/use-fields.js";
import type { Column } from "./use-list-options.js";
import type { TaskActions } from "./use-task-list.js";

export interface ProjectInfo {
  key: string;
  name: string;
  color: string;
}

export interface TaskListContextValue {
  // Who can be assigned and which labels fit depend on the task's project.
  peopleFor: (projectKey: string) => Person[];
  labelsFor: (projectKey: string) => LabelActions;
  // Labels to filter on; the same name in several projects shows once.
  filterLabels: Label[];
  // Set when the task comes from a project other than the view's own.
  projectOf: (task: Task) => ProjectInfo | undefined;
  urlOf: (task: Task) => string;
  // Set in My tasks, which shows extra columns.
  myTasks:
    | {
        workspaceName: string;
        // The project that holds tasks of your own, with no project.
        personalKey: string;
        // Every project a task can be moved to.
        projects: ProjectInfo[];
      }
    | undefined;
  // The id a row shows; My tasks leaves out the key of its own tasks.
  shownRef: (task: Task) => string;
  actions: TaskActions;
  sections: SectionActions;
  // Every task's subtasks, by the parent's id.
  subtasks: Map<string, Task[]>;
  findTask: (id: string) => Task | undefined;
  subtaskRows: SubtaskRows;
  drag: DragAndDrop;
  selection: Selection;
  // Every shown task in list order.
  ordered: Task[];
  isOpen: (task: Task) => boolean;
  canReorder: boolean;
  // The list columns the user shows, in order.
  columns: Column[];
  // Custom fields: the ones of a task's project, and the view's own for columns and filters.
  fieldsFor: (projectKey: string) => Field[];
  fields: FieldActions;
  viewFields: Field[];
  fieldDialog: FieldDialog;
  // Names for the people and items a task's fields point to.
  labelsOf: (task: Task) => Record<string, string>;
  // What tasks without a section are called.
  looseName: string;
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

// Subtasks stay in their parent's project.
function canNestUnder(task: Task, { drag }: TaskListContextValue) {
  if (drag.dragging?.kind !== "task") {
    return false;
  }
  return drag.dragging.tasks.every((moving) => moving.projectKey === task.projectKey);
}

// Where a task dragged over this one lands: before or after it, or onto it as a subtask.
export function taskDropSpot(
  event: DragEvent<HTMLElement>,
  task: Task,
  index: number,
  context: TaskListContextValue,
): DropSpot {
  const zone = dropZone(event);
  if (zone === "onto" && canNestUnder(task, context)) {
    return { kind: "nest", parentId: task.id };
  }
  const after = zone === "after" || (zone === "onto" && inLowerHalf(event));
  return { kind: "task", sectionId: task.sectionId, index: index + Number(after) };
}

// The outline on a task that something is being dropped onto.
export function isNestTarget({ drag }: TaskListContextValue, task: Task) {
  return drag.spot?.kind === "nest" && drag.spot.parentId === task.id;
}
