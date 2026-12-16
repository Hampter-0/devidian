import type { Task, UpdateTaskInput } from "@devidian/shared";
import { useState } from "react";
import { createTask, deleteTask, updateTask } from "./tasks.api.js";

function withReplaced(tasks: Task[], updated: Task) {
  return tasks.map((task) => {
    if (task.id === updated.id) {
      return updated;
    }
    return task;
  });
}

// Completed tasks stay in view until the list is reloaded, like in Asana.
export function useTaskList(projectKey: string, initialTasks: Task[]) {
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

  const actions = {
    add: (title: string) =>
      attempt(async () => {
        const created = await createTask(projectKey, title);
        setTasks((current) => [...current, created]);
      }),
    toggle: (task: Task) =>
      attempt(async () => {
        replace({ ...task, completed: !task.completed });
        try {
          replace(await updateTask(projectKey, task.number, { completed: !task.completed }));
        } catch (error) {
          replace(task);
          throw error;
        }
      }),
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

  return { tasks, failed, actions };
}

export type TaskActions = ReturnType<typeof useTaskList>["actions"];
