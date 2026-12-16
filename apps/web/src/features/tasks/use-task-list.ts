import type { Label, Section, Task, UpdateTaskInput } from "@devidian/shared";
import { useState } from "react";
import { createTask, deleteTask, updateTask } from "./tasks.api.js";
import { placeTask } from "./my-tasks.api.js";
import { useLabels, useOtherLabels, withLabel } from "./use-labels.js";
import { useSections } from "./use-sections.js";

function withReplaced(tasks: Task[], updated: Task) {
  return tasks.map((task) => {
    if (task.id === updated.id) {
      return updated;
    }
    return task;
  });
}

function withoutSection(tasks: Task[], sectionId: string) {
  return tasks.map((task) => {
    if (task.sectionId !== sectionId) {
      return task;
    }
    return { ...task, sectionId: null };
  });
}

// Keeps the labels on tasks in step with a label that was renamed, recoloured or removed.
function withChangedLabel(tasks: Task[], label: Label | null, id: string) {
  return tasks.map((task) => {
    if (!task.labels.some((item) => item.id === id)) {
      return task;
    }
    if (!label) {
      return { ...task, labels: task.labels.filter((item) => item.id !== id) };
    }
    return { ...task, labels: withLabel(task.labels, label) };
  });
}

// What a change looks like before the server answers; assignees wait for it.
function preview(changes: UpdateTaskInput, labels: Label[]): Partial<Task> {
  const { labelIds, assigneeIds: _assignees, ...fields } = changes;
  if (!labelIds) {
    return fields;
  }
  return { ...fields, labels: labels.filter((label) => labelIds.includes(label.id)) };
}

// The server answers with the task's place in its project; My tasks keeps its own.
function keepPlace(saved: Task, shown: Task, other: boolean) {
  if (!other) {
    return saved;
  }
  return { ...saved, sectionId: shown.sectionId, position: shown.position };
}

interface InitialData {
  tasks: Task[];
  sections: Section[];
  labels: Label[];
  // My tasks: the labels of the other projects its tasks come from.
  otherLabels?: Record<string, Label[]>;
}

// Completed tasks stay in view until the list is reloaded, so a misclick is easy to undo.
// Tasks of other projects only show in My tasks, where they keep their own place.
export function useTaskList(projectKey: string, initial: InitialData) {
  const [tasks, setTasks] = useState(initial.tasks);
  const [failed, setFailed] = useState(false);

  function replace(updated: Task) {
    setTasks((current) => withReplaced(current, updated));
  }

  async function attempt(action: () => Promise<void>) {
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    }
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
  }

  // A subtask moved out from under its task becomes a task of its own in its project too.
  async function place(task: Task, sectionId: string | null, position: number) {
    replace({ ...task, sectionId, position, parentId: null });
    try {
      if (task.parentId) {
        await updateTask(task.projectKey, task.number, { parentId: null });
      }
      await placeTask(task.id, { sectionId, position });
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
  const otherLabels = useOtherLabels(initial.otherLabels ?? {}, attempt, onLabelChanged);
  function labelsFor(key: string) {
    if (key === projectKey) {
      return labels;
    }
    return otherLabels(key);
  }

  const actions = {
    add: (title: string, sectionId: string | null) =>
      attempt(async () => {
        const created = await createTask(projectKey, title, { sectionId });
        setTasks((current) => [...current, created]);
      }),
    addSubtask: (parent: Task, title: string) =>
      attempt(async () => {
        const created = await createTask(parent.projectKey, title, { parentId: parent.id });
        setTasks((current) => [...current, created]);
      }),
    toggle: (task: Task) =>
      attempt(() =>
        optimistic(task, { completed: !task.completed }, { completed: !task.completed }),
      ),
    // Also turns a subtask back into a task of its own.
    move: moveTo,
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
    remove: (task: Task) =>
      attempt(async () => {
        await deleteTask(task.projectKey, task.number);
        // Its subtasks go with it, like in the database.
        setTasks((current) =>
          current.filter((item) => item.id !== task.id && item.parentId !== task.id),
        );
      }),
  };

  return { tasks, sections, labels, labelsFor, failed, actions };
}

export type TaskActions = ReturnType<typeof useTaskList>["actions"];
