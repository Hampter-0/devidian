import type { Person, Section, Task, TaskFilter } from "@devidian/shared";
import type { TaskListContextValue } from "./task-list-context.js";
import { groupTasks, positionsAt } from "./task-order.js";
import { useDragAndDrop } from "./use-drag-and-drop.js";
import { useSelection } from "./use-selection.js";
import { useTaskList } from "./use-task-list.js";

export interface TaskViewProps {
  projectKey: string;
  filter: TaskFilter;
  initialTasks: Task[];
  initialSections: Section[];
  people: Person[];
  openNumber: number | undefined;
  onFilterChange: (filter: TaskFilter) => void;
  onOpen: (number: number | undefined) => void;
}

// What the list and the board share: the tasks in their groups, picking, dragging and the open task.
export function useTaskView(props: TaskViewProps) {
  const { projectKey, people, openNumber, onOpen } = props;
  const { tasks, sections, failed, actions } = useTaskList(
    projectKey,
    props.initialTasks,
    props.initialSections,
  );
  const groups = groupTasks(tasks, sections.list);
  const sorted = groups.flatMap((group) => group.section ?? []);
  const selection = useSelection();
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
