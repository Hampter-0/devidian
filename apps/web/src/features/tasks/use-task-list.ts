import type {
  CreateTaskInput,
  FieldValue,
  Label,
  PlaceTaskInput,
  Section,
  Task,
  TaskFilter,
  TaskSprint,
  UpdateTaskInput,
} from "@devidian/shared";
import { useState } from "react";
import { useServerCopy } from "../../lib/live/use-server-copy.js";
import { setFieldValue } from "./fields/fields.api.js";
import { createTask, deleteTask, listTasks, updateTask } from "./tasks.api.js";
import type { ProjectInfo } from "./task-list-context.js";
import { putInProject } from "./task-extras.api.js";
import { useTaskExtras } from "./use-task-extras.js";
import { placeTask } from "./my-tasks.api.js";
import {
  completedNow,
  completion,
  keepPlace,
  preview,
  withChangedLabel,
  withoutSection,
  withReplaced,
  withStillShown,
} from "./task-list-helpers.js";
import { useLabels, useOtherLabels } from "./use-labels.js";
import { useSections } from "./use-sections.js";

interface InitialData {
  tasks: Task[];
  sections: Section[];
  labels: Label[];
  // The labels of the other projects its tasks can be in.
  otherLabels: Record<string, Label[]>;
  projects: Record<string, ProjectInfo>;
  // My tasks, where tasks of projects keep a place of their own.
  mine: boolean;
  userId: string;
  show: TaskFilter;
  // The sprint new tasks go in, by id or "current".
  addTo?: string;
  // Reads every task of the view again; My tasks reads its own list.
  reload?: () => Promise<Task[]>;
}

type NewTaskMore = Pick<CreateTaskInput, "dueDate" | "sprintId">;

// Completed tasks stay in view until the list is reloaded, so a misclick is easy to undo.
// A task that belongs to another project has a place of its own in this view.
export function useTaskList(projectKey: string, initial: InitialData) {
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(0);
  const busy = saving > 0;
  const [tasks, setTasks] = useServerCopy(initial.tasks, (current, loaded) => {
    // It may be from before the change that is being saved, which would undo it on the screen.
    if (busy) {
      return current;
    }
    return withStillShown(current, loaded, initial.show);
  });

  function replace(updated: Task) {
    setTasks((current) => withReplaced(current, updated));
  }

  async function attempt(action: () => Promise<void>) {
    setFailed(false);
    setSaving((count) => count + 1);
    try {
      await action();
    } catch {
      setFailed(true);
    }
    setSaving((count) => count - 1);
  }

  // Brings in what the server works out, such as new ID numbers, formulas and moved tasks.
  // With `alsoNew` it follows the server: tasks that left the view go and new ones come in.
  async function refresh(alsoNew = false) {
    const fresh = await (initial.reload ?? (() => listTasks(projectKey, "all")))();
    const byId = new Map(fresh.map((task) => [task.id, task]));
    setTasks((current) => {
      if (alsoNew) {
        const known = new Set(current.map(({ id }) => id));
        return fresh.filter(
          ({ id, completed }) => known.has(id) || (initial.show !== "completed" && !completed),
        );
      }
      return current.map((item) => byId.get(item.id) ?? item);
    });
  }

  function isOther(task: Task) {
    return task.projectKey !== projectKey;
  }

  // Shows the change at once and puts the task back if saving fails.
  async function optimistic(task: Task, changes: Partial<Task>, input: UpdateTaskInput) {
    const shown = { ...task, ...changes };
    replace(shown);
    try {
      const saved = await updateTask(task.projectKey, task.number, input);
      replace(keepPlace(saved, shown, isOther(saved)));
    } catch (error) {
      replace(task);
      throw error;
    }
    // The next round of a repeating task is a new one.
    if (task.repeat && input.completed) {
      await refresh(true);
    }
  }

  function savePlace(taskId: string, place: PlaceTaskInput) {
    if (initial.mine) {
      return placeTask(taskId, place);
    }
    return putInProject(taskId, projectKey, place);
  }

  // A subtask moved out from under its task becomes a task of its own in its project too.
  async function place(task: Task, sectionId: string | null, position: number) {
    replace({ ...task, sectionId, position, parentId: null });
    try {
      if (task.parentId) {
        await updateTask(task.projectKey, task.number, { parentId: null });
      }
      await savePlace(task.id, { sectionId, position });
    } catch (error) {
      replace(task);
      throw error;
    }
  }

  function moveTo(task: Task, sectionId: string | null, position: number) {
    if (isOther(task)) {
      return attempt(() => place(task, sectionId, position));
    }
    const changes = { sectionId, position, parentId: null };
    return attempt(() => optimistic(task, changes, changes));
  }

  // Deleting a section moves its tasks to the top, like the database does.
  const sections = useSections(projectKey, initial.sections, attempt, (sectionId) => {
    setTasks((current) => withoutSection(current, sectionId));
  });
  function onLabelChanged(label: Label | null, id: string) {
    setTasks((current) => withChangedLabel(current, label, id));
  }
  const labels = useLabels(projectKey, initial.labels, attempt, onLabelChanged);
  const otherLabels = useOtherLabels(initial.otherLabels, attempt, onLabelChanged);
  function labelsFor(key: string) {
    if (key === projectKey) {
      return labels;
    }
    return otherLabels(key);
  }

  const extras = useTaskExtras({
    projects: initial.projects,
    userId: initial.userId,
    attempt,
    replace,
    refresh: () => refresh(true),
  });

  const actions = {
    ...extras.actions,
    add: (title: string, sectionId: string | null, more: NewTaskMore = {}) =>
      attempt(async () => {
        const created = await createTask(projectKey, title, {
          sectionId,
          sprintId: initial.addTo,
          ...more,
        });
        setTasks((current) => [...current, created]);
      }),
    addSubtask: (parent: Task, title: string) =>
      attempt(async () => {
        const created = await createTask(parent.projectKey, title, { parentId: parent.id });
        setTasks((current) => [...current, created]);
      }),
    toggle: (task: Task) =>
      attempt(async () => {
        const change = completion(task);
        await optimistic(task, { ...change, completedAt: completedNow(!task.completed) }, change);
      }),
    // Also turns a subtask back into a task of its own.
    move: moveTo,
    // Without a sprint it goes to the backlog; a subtask becomes a task of its own.
    setSprint: (task: Task, sprint: TaskSprint | null, position = task.position) => {
      const place = { parentId: null, position };
      const input = { ...place, sprintId: sprint?.id ?? null };
      return attempt(() => optimistic(task, { ...place, sprint }, input));
    },
    nest: (task: Task, parent: Task, position = task.position) => {
      const place = { parentId: parent.id, position };
      return attempt(() => optimistic(task, { ...place, sectionId: null }, place));
    },
    // From a menu: the task goes to the end; `after` keeps several moved tasks in order.
    moveToSection: (task: Task, sectionId: string | null, after = 0) => {
      const position = Math.max(0, ...tasks.map((item) => item.position)) + 1 + after;
      return moveTo(task, sectionId, position);
    },
    update: (task: Task, changes: UpdateTaskInput) =>
      attempt(() => optimistic(task, preview(changes, labelsFor(task.projectKey).list), changes)),
    setField: (task: Task, fieldId: string, value: FieldValue) =>
      attempt(async () => {
        const shown = { ...task, fields: { ...task.fields, [fieldId]: value } };
        replace(shown);
        try {
          const saved = await setFieldValue(task.projectKey, task.number, fieldId, value);
          replace(keepPlace(saved, shown, isOther(saved)));
        } catch (error) {
          replace(task);
          throw error;
        }
        // A parent's formulas can add up its subtasks.
        if (task.parentId) {
          await refresh();
        }
      }),
    remove: (task: Task) =>
      attempt(async () => {
        await deleteTask(task.projectKey, task.number);
        // Its subtasks go with it, like in the database.
        setTasks((current) =>
          current.filter((item) => item.id !== task.id && item.parentId !== task.id),
        );
      }),
  };

  return {
    // Whether a change is on its way to the server.
    busy,
    tasks,
    projects: extras.projects,
    sections,
    labels,
    labelsFor,
    failed,
    actions,
    attempt,
    refresh,
  };
}

export type TaskListState = ReturnType<typeof useTaskList>;
export type TaskActions = TaskListState["actions"];
