import {
  taskRef,
  type Field,
  type Label,
  type Person,
  type Section,
  type Task,
} from "@devidian/shared";
import { useState } from "react";
import { todayIsoDate } from "../../lib/iso-date.js";
import { taskUrl } from "./components/task-menu.js";
import type { ProjectInfo, TaskListContextValue } from "./task-list-context.js";
import { groupTasks, positionsAt } from "./task-order.js";
import { useDragAndDrop } from "./use-drag-and-drop.js";
import { useSelection } from "./use-selection.js";
import { useSubtaskRows } from "./use-subtask-rows.js";
import { groupByField } from "./task-field-groups.js";
import { sortTasks } from "./task-sort.js";
import {
  myTasksOf,
  nestable,
  shownTasks,
  subtasksByParent,
  uniqueByName,
  uniquePeople,
} from "./task-view-helpers.js";
import { myTasksReload, visibleColumns } from "./task-view-helpers.js";
import { useViewFields } from "./fields/use-view-fields.js";
import { useListOptions } from "./use-list-options.js";
import { useTaskList } from "./use-task-list.js";
import type { ViewChanges, ViewSettings } from "./view-settings.js";

export interface TaskViewProps {
  projectKey: string;
  settings: ViewSettings;
  // The signed-in user, for "Just my tasks".
  userId: string;
  initialTasks: Task[];
  initialSections: Section[];
  initialLabels: Label[];
  initialFields: Field[];
  people: Person[];
  // My tasks: the other projects its tasks come from.
  others?: OtherProjects;
  // My tasks: shown as who can see tasks from projects.
  workspaceName?: string;
  isOpen: (task: Task) => boolean;
  // Where a task's link leads; by default its project's list.
  urlOf?: (task: Task) => string;
  onSettingsChange: (changes: ViewChanges) => void;
  onOpen: (task: Task | undefined) => void;
}

export interface OtherProjects {
  projects: Record<string, ProjectInfo>;
  labels: Record<string, Label[]>;
  people: Record<string, Person[]>;
  fields: Record<string, Field[]>;
}

// My tasks keeps one set of list options; projects each their own.
function listName(projectKey: string, others: OtherProjects | undefined) {
  if (others) {
    return "my-tasks";
  }
  return projectKey;
}

// In My tasks the tasks without a section are the ones that were just assigned to you.
function looseNameOf(others: OtherProjects | undefined) {
  if (others) {
    return "Recently assigned";
  }
  return "No section";
}

// What the list and the board share: the tasks in their groups, picking, dragging and the open task.
export function useTaskView(props: TaskViewProps) {
  const { projectKey, people, others, settings, onOpen } = props;
  const [query, setQuery] = useState("");
  const options = useListOptions(listName(projectKey, others));
  const list = useTaskList(projectKey, {
    tasks: props.initialTasks,
    sections: props.initialSections,
    labels: props.initialLabels,
    otherLabels: others?.labels,
    reload: myTasksReload(others),
  });
  const { tasks, sections, labels, labelsFor, failed, actions } = list;
  const otherKeys = Object.keys(others?.projects ?? {});
  const filterLabels = uniqueByName([
    ...labels.list,
    ...otherKeys.flatMap((key) => labelsFor(key).list),
  ]);
  const allPeople = uniquePeople([...people, ...Object.values(others?.people ?? {}).flat()]);
  const fields = useViewFields({
    projectKey,
    initialFields: props.initialFields,
    otherFields: others?.fields,
    people: allPeople,
    attempt: list.attempt,
    refresh: list.refresh,
  });
  const today = todayIsoDate();
  const order = {
    today,
    nameOf: (id: string | null) => allPeople.find((person) => person.id === id)?.name ?? null,
    projectNameOf: (task: Task) => others?.projects[task.projectKey]?.name ?? null,
    fieldOf: fields.fieldOf,
    labelsOf: fields.labelsOf,
  };
  const filter = { userId: props.userId, today, labels: filterLabels, query };
  const shown = sortTasks(shownTasks(tasks, settings, filter), settings, order);
  const groups = groupTasks(shown, sections.list, settings.sort !== undefined);
  const sorted = groups.flatMap((group) => group.section ?? []);
  const fieldGroups = groupByField(
    groups.flatMap((group) => group.tasks),
    settings.group,
    order,
  );
  const selection = useSelection();
  const subtaskRows = useSubtaskRows(options.subtasksExpanded);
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
    myTasks: myTasksOf(props.workspaceName, projectKey, Object.values(others?.projects ?? {})),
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
    ordered: (fieldGroups ?? groups).flatMap((group) => group.tasks),
    // Dragging puts tasks in order, which a sort or a grouping would hide.
    canReorder: !settings.sort && !settings.group,
    columns: visibleColumns(options.hidden, others !== undefined, fields.viewFields),
    fieldsFor: fields.fields.fieldsFor,
    fields: fields.fields,
    viewFields: fields.viewFields,
    fieldDialog: fields.dialog,
    labelsOf: fields.labelsOf,
    looseName: looseNameOf(others),
    isOpen: props.isOpen,
    onOpen,
  };
  const open = tasks.find(props.isOpen);
  function close() {
    onOpen(undefined);
  }
  return {
    context,
    groups,
    fieldGroups,
    sorted,
    failed,
    open,
    close,
    canAdd: settings.show !== "completed",
    query,
    setQuery,
    options,
    people: allPeople,
    projects: Object.values(others?.projects ?? {}),
  };
}

export type TaskView = ReturnType<typeof useTaskView>;
