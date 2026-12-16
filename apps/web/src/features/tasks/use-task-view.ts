import {
  taskRef,
  type Label,
  type Person,
  type Section,
  type Task,
  type TaskFilter,
} from "@devidian/shared";
import { taskUrl } from "./components/task-menu.js";
import type { ProjectInfo, TaskListContextValue } from "./task-list-context.js";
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
  // My tasks: the other projects its tasks come from.
  others?: OtherProjects;
  // My tasks: shown as who can see tasks from projects.
  workspaceName?: string;
  isOpen: (task: Task) => boolean;
  // Where a task's link leads; by default its project's list.
  urlOf?: (task: Task) => string;
  onFilterChange: (filter: TaskFilter) => void;
  onLabelFilterChange: (labelIds: string[]) => void;
  onOpen: (task: Task | undefined) => void;
}

export interface OtherProjects {
  projects: Record<string, ProjectInfo>;
  labels: Record<string, Label[]>;
  people: Record<string, Person[]>;
}

// Subtasks live in their parent's panel, unless it isn't shown; the label filter keeps tasks
// with any picked label, by name, so it works across projects.
function shownTasks(tasks: Task[], labelFilter: string[], labels: Label[]) {
  const ids = new Set(tasks.map((task) => task.id));
  const topLevel = tasks.filter((task) => task.parentId === null || !ids.has(task.parentId));
  if (labelFilter.length === 0) {
    return topLevel;
  }
  const names = labels.filter((label) => labelFilter.includes(label.id)).map(({ name }) => name);
  return topLevel.filter((task) => task.labels.some((label) => names.includes(label.name)));
}

function myTasksOf(workspaceName: string | undefined) {
  if (workspaceName === undefined) {
    return undefined;
  }
  return { workspaceName };
}

function uniqueByName(labels: Label[]) {
  const seen = new Set<string>();
  return labels.filter((label) => {
    if (seen.has(label.name)) {
      return false;
    }
    seen.add(label.name);
    return true;
  });
}

function subtasksByParent(tasks: Task[]) {
  const byParent = new Map<string, Task[]>();
  for (const task of [...tasks].sort((a, b) => a.position - b.position)) {
    if (task.parentId) {
      byParent.set(task.parentId, [...(byParent.get(task.parentId) ?? []), task]);
    }
  }
  return byParent;
}

// Tasks with subtasks of their own can't go one level down, nothing goes under itself, and
// subtasks stay in their parent's project.
function nestable(moving: Task[], parent: Task | undefined, byParent: Map<string, Task[]>) {
  return moving.filter(
    (task) =>
      task.id !== parent?.id && !byParent.has(task.id) && task.projectKey === parent?.projectKey,
  );
}

// What the list and the board share: the tasks in their groups, picking, dragging and the open task.
export function useTaskView(props: TaskViewProps) {
  const { projectKey, people, others, onOpen } = props;
  const { tasks, sections, labels, labelsFor, failed, actions } = useTaskList(projectKey, {
    tasks: props.initialTasks,
    sections: props.initialSections,
    labels: props.initialLabels,
    otherLabels: others?.labels,
  });
  const otherKeys = Object.keys(others?.projects ?? {});
  const filterLabels = uniqueByName([
    ...labels.list,
    ...otherKeys.flatMap((key) => labelsFor(key).list),
  ]);
  const shown = shownTasks(tasks, props.labelFilter, filterLabels);
  const groups = groupTasks(shown, sections.list);
  const sorted = groups.flatMap((group) => group.section ?? []);
  const selection = useSelection();
  const subtaskRows = useSubtaskRows();
  const byParent = subtasksByParent(tasks);
  const drag = useDragAndDrop({
    task: (moving, sectionId, index) => {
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
      fits.forEach((task) => void actions.nest(task, parent));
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

  const context: TaskListContextValue = {
    peopleFor: (key) => {
      if (key === projectKey) {
        return people;
      }
      return others?.people[key] ?? [];
    },
    labelsFor,
    filterLabels,
    projectOf: (task) => others?.projects[task.projectKey],
    myTasks: myTasksOf(props.workspaceName),
    urlOf: props.urlOf ?? ((task) => taskUrl(task.projectKey, task.number)),
    shownRef: (task) => {
      if (others && task.projectKey === projectKey) {
        return `#${String(task.number)}`;
      }
      return taskRef(task.projectKey, task.number);
    },
    actions,
    sections,
    subtasks: byParent,
    findTask: (id) => tasks.find((task) => task.id === id),
    subtaskRows,
    drag,
    selection,
    ordered: groups.flatMap((group) => group.tasks),
    isOpen: props.isOpen,
    onOpen,
  };
  const open = tasks.find(props.isOpen);
  function close() {
    onOpen(undefined);
  }
  return { context, groups, sorted, failed, open, close, canAdd: props.filter !== "completed" };
}

export type TaskView = ReturnType<typeof useTaskView>;
