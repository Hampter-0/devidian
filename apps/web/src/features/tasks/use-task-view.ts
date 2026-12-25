import {
  taskRef,
  type Field,
  type Label,
  type Person,
  type Section,
  type Task,
} from "@devidian/shared";
import { useState } from "react";
import { useLiveReload } from "../../lib/live/use-live-reload.js";
import { todayIsoDate } from "../../lib/iso-date.js";
import { taskUrl } from "./task-types.js";
import type { TaskListContextValue } from "./task-list-context.js";
import { copySection } from "./copy-section.js";
import { foldingOf, LOOSE_ID } from "./folding.js";
import { groupTasks } from "./task-order.js";
import { useTaskDrag } from "./use-task-drag.js";
import { useSelection } from "./use-selection.js";
import { useSubtaskRows } from "./use-subtask-rows.js";
import { groupByField } from "./task-field-groups.js";
import { sortTasks } from "./task-sort.js";
import {
  looseNameOf,
  myTasksReload,
  optionsName,
  projectsBesides,
  shownTasks,
  sprintsIn,
  sprintToAddTo,
  subtasksByParent,
  uniqueByName,
  uniquePeople,
  visibleColumns,
  type Layout,
} from "./task-view-helpers.js";
import { useViewFields } from "./fields/use-view-fields.js";
import { useCardImages } from "./use-card-images.js";
import { useListOptions } from "./use-list-options.js";
import type { OtherProjects } from "./other-projects.js";
import { useTaskDialogs } from "./use-task-dialogs.js";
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
  // The other projects its tasks can be in.
  others: OtherProjects;
  workspaceName: string;
  // Shows My tasks rather than a project.
  mine?: boolean;
  // Shows the tasks of every project, to look at in saved views.
  across?: boolean;
  // Each has its own options.
  layout?: Layout;
  // Whether the cards of a project's board show images.
  cardImages?: boolean;
  // What the options are kept under, when it isn't the project.
  optionsName?: string;
  // Leaves out more tasks than the settings do.
  narrow?: (task: Task) => boolean;
  isOpen: (task: Task) => boolean;
  // Reads the view's tasks again; by default its project's or My tasks.
  reload?: () => Promise<Task[]>;
  onSettingsChange: (changes: ViewChanges) => void;
  onOpen: (task: Task | undefined) => void;
}

// A view with tasks of several projects hears about all tasks.
function livePlace(projectKey: string, across: boolean) {
  if (across) {
    return "tasks";
  }
  return `project:${projectKey}`;
}

// What the list, the board and the calendar share: the tasks in their groups, picking, dragging and the open task.
export function useTaskView(props: TaskViewProps) {
  const {
    projectKey,
    people,
    others,
    settings,
    onOpen,
    across = false,
    narrow = () => true,
  } = props;
  const mine = across || props.mine === true;
  const [query, setQuery] = useState("");
  const options = useListOptions(
    props.optionsName ?? optionsName(projectKey, mine, props.layout ?? "list"),
  );
  const list = useTaskList(projectKey, {
    tasks: props.initialTasks,
    sections: props.initialSections,
    labels: props.initialLabels,
    otherLabels: others.labels,
    projects: others.projects,
    mine,
    userId: props.userId,
    reload: props.reload ?? myTasksReload(mine),
    show: settings.show,
    addTo: sprintToAddTo(settings, mine, sprintsIn(props.initialTasks, mine)),
  });
  useLiveReload(livePlace(projectKey, mine || props.reload !== undefined), list.busy);
  const { tasks, sections, labels, labelsFor, failed, actions } = list;
  const otherKeys = Object.keys(others.labels);
  const filterLabels = uniqueByName([
    ...labels.list,
    ...otherKeys.flatMap((key) => labelsFor(key).list),
  ]);
  const allPeople = uniquePeople([...people, ...Object.values(others.people).flat()]);
  const fields = useViewFields({
    projectKey,
    initialFields: props.initialFields,
    otherFields: others.fields,
    people: allPeople,
    attempt: list.attempt,
    refresh: list.refresh,
  });
  const cardImages = useCardImages({
    projectKey,
    initial: props.cardImages,
    attempt: list.attempt,
  });
  const today = todayIsoDate();
  const projectsOf = projectsBesides(projectKey, tasks);
  const dialogs = useTaskDialogs();
  const order = {
    today,
    nameOf: (id: string | null) => allPeople.find((person) => person.id === id)?.name ?? null,
    projectNameOf: (task: Task) => projectsOf(task)[0]?.name ?? null,
    fieldOf: fields.fieldOf,
    labelsOf: fields.labelsOf,
  };
  const filter = { userId: props.userId, today, labels: filterLabels, query };
  const shown = sortTasks(shownTasks(tasks, settings, filter).filter(narrow), settings, order);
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
  const drag = useTaskDrag({ tasks, groups, sorted, byParent, list, subtaskRows });

  const groupIds = fieldGroups?.map(({ id }) => id);
  const folding = foldingOf(
    options,
    groupIds ?? groups.map(({ section }) => section?.id ?? LOOSE_ID),
  );

  const open = tasks.find(props.isOpen);
  const context: TaskListContextValue = {
    peopleFor: (key) => {
      if (key === projectKey) {
        return people;
      }
      // Someone's own task that was shared with you has a project you don't see.
      return others.people[key] ?? people;
    },
    labelsFor,
    filterLabels,
    projectKey,
    userId: props.userId,
    workspaceName: props.workspaceName,
    nameOf: (id) => order.nameOf(id) ?? "Someone",
    projectsOf,
    projects: list.projects,
    myTasks: mine,
    across,
    dialogs,
    cardImages,
    urlOf: taskUrl,
    shownRef: (task) => {
      if (task.projects.length === 0 && !task.parentId) {
        return `#${String(task.number)}`;
      }
      return taskRef(task.projectKey, task.number);
    },
    actions,
    sections,
    duplicateSection: (section, index) =>
      void copySection(projectKey, list, section, sections.positionAt(index + 1)),
    folding,
    placeOf: (task) => task.sectionId,
    subtasks: byParent,
    findTask: (id) => tasks.find((task) => task.id === id),
    subtaskRows,
    drag,
    selection,
    ordered: (fieldGroups ?? groups).flatMap((group) => group.tasks),
    // Dragging puts tasks in order, which a sort or a grouping would hide.
    canReorder: !settings.sort && !settings.group,
    columns: visibleColumns(
      options.hidden,
      { myTasks: mine, across },
      fields.viewFields,
      props.layout,
    ),
    fieldsFor: fields.fields.fieldsFor,
    taskFields: (task) => fields.taskFields(task),
    fields: fields.fields,
    viewFields: fields.viewFields,
    fieldDialog: fields.dialog,
    labelsOf: fields.labelsOf,
    looseName: looseNameOf(mine),
    isOpen: props.isOpen,
    panelOpen: open !== undefined,
    onOpen,
  };
  function close() {
    onOpen(undefined);
  }
  return {
    context,
    list,
    tasks,
    sprints: sprintsIn(tasks, mine),
    groups,
    fieldGroups,
    sorted,
    failed,
    open,
    close,
    // A new task needs a project, which this view has several of.
    canAdd: settings.show !== "completed" && !across,
    query,
    setQuery,
    options,
    people: allPeople,
    projects: list.projects,
  };
}

export type TaskView = ReturnType<typeof useTaskView>;
