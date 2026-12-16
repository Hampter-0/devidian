import type { Label, Person, Section, Task, TaskFilter } from "@devidian/shared";
import type { TaskListContextValue } from "./task-list-context.js";
import { groupTasks, positionsAt } from "./task-order.js";
import { useDragAndDrop } from "./use-drag-and-drop.js";
import { useSelection } from "./use-selection.js";
import { useSubtaskRows } from "./use-subtask-rows.js";
import { useTaskList } from "./use-task-list.js";

export interface TaskViewProps {
  projectKey: string;
  filter: TaskFilter;
  initialTasks: Task[];
  initialSections: Section[];
  initialLabels: Label[];
  labelFilter: string[];
  people: Person[];
  openNumber: number | undefined;
  onFilterChange: (filter: TaskFilter) => void;
  onLabelFilterChange: (labelIds: string[]) => void;
  onOpen: (number: number | undefined) => void;
}

// Subtasks live in their parent's panel; the label filter keeps tasks with any picked label.
function shownTasks(tasks: Task[], labelFilter: string[]) {
  const topLevel = tasks.filter((task) => task.parentId === null);
  if (labelFilter.length === 0) {
    return topLevel;
  }
  return topLevel.filter((task) => task.labels.some((label) => labelFilter.includes(label.id)));
}

function subtasksByParent(tasks: Task[]) {
  const byParent = new Map<string, Task[]>();
  for (const task of [...tasks].sort((a, b) => a.number - b.number)) {
    if (task.parentId) {
      byParent.set(task.parentId, [...(byParent.get(task.parentId) ?? []), task]);
    }
  }
  return byParent;
}

// What the list and the board share: the tasks in their groups, picking, dragging and the open task.
export function useTaskView(props: TaskViewProps) {
  const { projectKey, people, openNumber, onOpen } = props;
  const { tasks, sections, labels, failed, actions } = useTaskList(projectKey, {
    tasks: props.initialTasks,
    sections: props.initialSections,
    labels: props.initialLabels,
  });
  const groups = groupTasks(shownTasks(tasks, props.labelFilter), sections.list);
  const sorted = groups.flatMap((group) => group.section ?? []);
  const selection = useSelection();
  const subtaskRows = useSubtaskRows();
  const drag = useDragAndDrop({
    task: (moving, sectionId, index) => {
      const group = groups.find((item) => (item.section?.id ?? null) === sectionId);
      const positions = positionsAt(group?.tasks ?? [], moving, index);
      moving.forEach((task, at) => void actions.move(task, sectionId, positions[at] ?? at));
    },
    section: (section, index) => {
      const [position = 1] = positionsAt(sorted, [section], index);
      void sections.move(section, position);
    },
  });

  const context: TaskListContextValue = {
    projectKey,
    people,
    actions,
    sections,
    labels,
    subtasks: subtasksByParent(tasks),
    findTask: (id) => tasks.find((task) => task.id === id),
    subtaskRows,
    drag,
    selection,
    ordered: groups.flatMap((group) => group.tasks),
    openNumber,
    onOpen: (task: Task) => {
      onOpen(task.number);
    },
  };
  const open = tasks.find((task) => task.number === openNumber);
  function close() {
    onOpen(undefined);
  }
  return { context, groups, sorted, failed, open, close, canAdd: props.filter !== "completed" };
}

export type TaskView = ReturnType<typeof useTaskView>;
