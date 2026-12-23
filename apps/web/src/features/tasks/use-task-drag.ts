import type { Section, Task } from "@devidian/shared";
import { positionsAt, type TaskGroup } from "./task-order.js";
import { nestable } from "./task-view-helpers.js";
import { useDragAndDrop } from "./use-drag-and-drop.js";
import type { SubtaskRows } from "./use-subtask-rows.js";
import type { useTaskList } from "./use-task-list.js";

interface TaskDragInput {
  tasks: Task[];
  groups: TaskGroup[];
  // The sections in the order they show.
  sorted: Section[];
  byParent: Map<string, Task[]>;
  list: ReturnType<typeof useTaskList>;
  subtaskRows: SubtaskRows;
  // Where dropped tasks go when the view isn't split in sections.
  onMove?: (moving: Task[], placeId: string | null, index: number) => void;
}

// What dropping a task or a section does.
export function useTaskDrag(input: TaskDragInput) {
  const { tasks, groups, sorted, byParent, list, subtaskRows, onMove } = input;
  const { actions, sections } = list;
  return useDragAndDrop({
    task: (moving, sectionId, index) => {
      if (onMove) {
        onMove(moving, sectionId, index);
        return;
      }
      const group = groups.find((item) => (item.section?.id ?? null) === sectionId);
      const positions = positionsAt(group?.tasks ?? [], moving, index);
      moving.forEach((task, at) => void actions.move(task, sectionId, positions[at] ?? at));
    },
    nest: (moving, parentId) => {
      const parent = tasks.find((task) => task.id === parentId);
      const fits = nestable(moving, parent, byParent);
      if (!parent || fits.length === 0) {
        return;
      }
      const siblings = byParent.get(parentId) ?? [];
      const positions = positionsAt(siblings, fits, siblings.length);
      fits.forEach((task, at) => void actions.nest(task, parent, positions[at] ?? at));
      subtaskRows.open(parent.id);
    },
    subtask: (moving, parentId, index) => {
      const parent = tasks.find((task) => task.id === parentId);
      const fits = nestable(moving, parent, byParent);
      if (!parent) {
        return;
      }
      const positions = positionsAt(byParent.get(parentId) ?? [], fits, index);
      fits.forEach((task, at) => void actions.nest(task, parent, positions[at] ?? at));
    },
    section: (section, index) => {
      const [position = 1] = positionsAt(sorted, [section], index);
      void sections.move(section, position);
    },
  });
}
