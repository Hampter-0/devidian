import type { Section, Task } from "@devidian/shared";

export interface TaskGroup {
  section: Section | null;
  tasks: Task[];
}

interface Positioned {
  position: number;
}

export function byPosition(a: Positioned, b: Positioned) {
  return a.position - b.position;
}

function inOrder(tasks: Task[], sorted: boolean) {
  if (sorted) {
    return tasks;
  }
  return [...tasks].sort(byPosition);
}

// Tasks without a section come first, then every section in order, even empty ones.
// Tasks keep the order they come in when the view is sorted, else the order they were dragged into.
export function groupTasks(tasks: Task[], sections: Section[], sorted = false): TaskGroup[] {
  const ordered = inOrder(tasks, sorted);
  const loose = { section: null, tasks: ordered.filter((task) => task.sectionId === null) };
  const grouped = [...sections].sort(byPosition).map((section) => ({
    section,
    tasks: ordered.filter((task) => task.sectionId === section.id),
  }));
  return [loose, ...grouped];
}

// Positions for `count` items spread evenly between two neighbours, so nothing else has to move.
export function positionsBetween(
  before: Positioned | undefined,
  after: Positioned | undefined,
  count: number,
) {
  const steps = Array.from({ length: count }, (_, step) => step + 1);
  if (before && after) {
    const gap = (after.position - before.position) / (count + 1);
    return steps.map((step) => before.position + gap * step);
  }
  if (before) {
    return steps.map((step) => before.position + step);
  }
  if (after) {
    return steps.map((step) => after.position - count - 1 + step);
  }
  return steps;
}

// Where items land when they are dropped before the item at `index` in `items`, in their order.
export function positionsAt<T extends Positioned & { id: string }>(
  items: T[],
  moving: T[],
  index: number,
) {
  const ids = new Set(moving.map((item) => item.id));
  const others = items.filter((item) => !ids.has(item.id));
  const movedAbove = items.slice(0, index).filter((item) => ids.has(item.id)).length;
  const at = index - movedAbove;
  return positionsBetween(others[at - 1], others[at], moving.length);
}

// Where Add task in the toolbar puts the new task: with the loose tasks when there are any,
// else in the first section. My tasks always starts with its newly assigned tasks.
export function firstAddTarget(groups: TaskGroup[], myTasks: boolean) {
  const [loose, first] = groups;
  if (myTasks || loose?.tasks.length || !first) {
    return null;
  }
  return first.section?.id ?? null;
}

interface ShownRules {
  sectionCount: number;
  myTasks: boolean;
  hideEmpty: boolean;
  // A task is being added to the group, or the group was just made.
  busy: boolean;
}

// Sections show unless empty ones are hidden. The loose tasks always show in My tasks, elsewhere
// only when there are some or there are no sections.
export function isShown(group: TaskGroup, rules: ShownRules) {
  if (rules.busy || group.tasks.length > 0) {
    return true;
  }
  if (group.section) {
    return !rules.hideEmpty;
  }
  return rules.sectionCount === 0 || (rules.myTasks && !rules.hideEmpty);
}
