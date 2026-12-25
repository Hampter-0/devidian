import type { Field, Label, Person, Section, Sprint, Task } from "@devidian/shared";
import { createContext, useContext, type DragEvent, type MouseEvent } from "react";
import { nestable } from "./task-view-helpers.js";
import { dropZone, inLowerHalf, type DragAndDrop, type DropSpot } from "./use-drag-and-drop.js";
import type { LabelActions } from "./use-labels.js";
import type { Folding } from "./folding.js";
import type { CardImages } from "./use-card-images.js";
import type { SectionActions } from "./use-sections.js";
import type { Selection } from "./use-selection.js";
import type { SubtaskRows } from "./use-subtask-rows.js";
import type { FieldDialog } from "./fields/use-field-dialog.js";
import type { FieldActions } from "./fields/use-fields.js";
import type { Column } from "./use-list-options.js";
import type { TaskDialogs } from "./use-task-dialogs.js";
import type { TaskActions } from "./use-task-list.js";

export interface ProjectInfo {
  key: string;
  name: string;
  color: string;
  // Unknown for a project that only came along with a task.
  isPrivate?: boolean;
}

export interface TaskListContextValue {
  // Who can be assigned and which labels fit depend on the task's project.
  peopleFor: (projectKey: string) => Person[];
  labelsFor: (projectKey: string) => LabelActions;
  // Labels to filter on; the same name in several projects shows once.
  filterLabels: Label[];
  // The project the view shows; in My tasks the one that holds your own tasks.
  projectKey: string;
  userId: string;
  workspaceName: string;
  nameOf: (userId: string | null) => string;
  // The task's projects besides the one the view shows; a subtask is in its task's projects.
  projectsOf: (task: Task) => ProjectInfo[];
  // Every project a task can be added to.
  projects: ProjectInfo[];
  urlOf: (task: Task) => string;
  // My tasks: tasks from everywhere in sections of your own.
  myTasks: boolean;
  // Tasks of every project, for anyone. Most of My tasks goes for it too, so that is also on.
  across: boolean;
  // The id a row shows; My tasks leaves out the key of its own tasks.
  shownRef: (task: Task) => string;
  actions: TaskActions;
  sections: SectionActions;
  duplicateSection: (section: Section, index: number) => void;
  folding: Folding;
  // The section a task is in, or its sprint where the view shows those.
  placeOf: (task: Task) => string | null;
  // Only known where the view shows sprints.
  sprints?: Sprint[];
  // Every task's subtasks, by the parent's id.
  subtasks: Map<string, Task[]>;
  findTask: (id: string) => Task | undefined;
  subtaskRows: SubtaskRows;
  drag: DragAndDrop;
  selection: Selection;
  // Every shown task in list order.
  ordered: Task[];
  isOpen: (task: Task) => boolean;
  // Whether any task shows in the panel.
  panelOpen: boolean;
  canReorder: boolean;
  // The list columns the user shows, in order.
  columns: Column[];
  // Custom fields: the ones of a task's project, and the view's own for columns and filters.
  fieldsFor: (projectKey: string) => Field[];
  // The fields of all projects the task is in.
  taskFields: (task: Task) => Field[];
  // Whether cards show images.
  cardImages: CardImages;
  // Dialogs about one task, such as copying it.
  dialogs: TaskDialogs;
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
// Whether any of the dragged tasks can go under this one.
export function canNestUnder(task: Task, { drag, subtasks }: TaskListContextValue) {
  return drag.dragging?.kind === "task" && nestable(drag.dragging.tasks, task, subtasks).length > 0;
}

// Where a card dragged over this one lands; the board has no dropping onto a card.
export function cardDropSpot(event: DragEvent<HTMLElement>, task: Task, index: number): DropSpot {
  const after = inLowerHalf(event);
  return { kind: "task", sectionId: task.sectionId, index: index + Number(after) };
}

function isOwnSubtask(task: Task, { drag }: TaskListContextValue) {
  return (
    drag.dragging?.kind === "task" &&
    drag.dragging.tasks.every((moving) => moving.parentId === task.id)
  );
}

// Where a task dragged over this one lands: before or after it, or onto it as a subtask.
// Below a task that shows its subtasks is the place of its first subtask.
export function taskDropSpot(
  event: DragEvent<HTMLElement>,
  task: Task,
  index: number,
  context: TaskListContextValue,
): DropSpot {
  const zone = dropZone(event);
  const fits = canNestUnder(task, context);
  // A subtask is already under its own task, so there it only goes above or below.
  if (zone === "onto" && fits && !isOwnSubtask(task, context)) {
    return { kind: "nest", parentId: task.id };
  }
  const after = zone === "after" || (zone === "onto" && inLowerHalf(event));
  if (after && fits && context.subtasks.has(task.id) && context.subtaskRows.isExpanded(task.id)) {
    return { kind: "subtask", parentId: task.id, index: 0 };
  }
  return { kind: "task", sectionId: context.placeOf(task), index: index + Number(after) };
}

// The outline on a task that something is being dropped onto.
export function isNestTarget({ drag }: TaskListContextValue, task: Task) {
  return drag.spot?.kind === "nest" && drag.spot.parentId === task.id;
}
