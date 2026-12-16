import type { Section, Task, UpdateTaskInput } from "@devidian/shared";
import { useState } from "react";
import { createTask, deleteTask, updateTask } from "./tasks.api.js";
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

// Completed tasks stay in view until the list is reloaded, so a misclick is easy to undo.
export function useTaskList(projectKey: string, initialTasks: Task[], initialSections: Section[]) {
  const [tasks, setTasks] = useState(initialTasks);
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

  // Shows the change at once and puts the task back if saving fails.
  async function optimistic(task: Task, changes: Partial<Task>, input: UpdateTaskInput) {
    replace({ ...task, ...changes });
    try {
      replace(await updateTask(projectKey, task.number, input));
    } catch (error) {
      replace(task);
      throw error;
    }
  }

  // Deleting a section moves its tasks to the top, like the database does.
  const sections = useSections(projectKey, initialSections, attempt, (sectionId) => {
    setTasks((current) => withoutSection(current, sectionId));
  });

  const actions = {
    add: (title: string, sectionId: string | null) =>
      attempt(async () => {
        const created = await createTask(projectKey, title, sectionId);
        setTasks((current) => [...current, created]);
      }),
    toggle: (task: Task) =>
      attempt(() =>
        optimistic(task, { completed: !task.completed }, { completed: !task.completed }),
      ),
    move: (task: Task, sectionId: string | null, position: number) =>
      attempt(() => optimistic(task, { sectionId, position }, { sectionId, position })),
    // From a menu: the task goes to the end; `after` keeps several moved tasks in order.
    moveToSection: (task: Task, sectionId: string | null, after = 0) => {
      const position = Math.max(0, ...tasks.map((item) => item.position)) + 1 + after;
      return attempt(() => optimistic(task, { sectionId, position }, { sectionId, position }));
    },
    update: (task: Task, changes: UpdateTaskInput) =>
      attempt(async () => {
        replace(await updateTask(projectKey, task.number, changes));
      }),
    remove: (task: Task) =>
      attempt(async () => {
        await deleteTask(projectKey, task.number);
        setTasks((current) => current.filter((item) => item.id !== task.id));
      }),
  };

  return { tasks, sections, failed, actions };
}

export type TaskActions = ReturnType<typeof useTaskList>["actions"];
