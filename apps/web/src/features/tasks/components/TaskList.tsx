import type { Task, TaskFilter } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { createTask, deleteTask, updateTask } from "../tasks.api.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { TaskFilterMenu } from "./TaskFilterMenu.js";
import { TaskRow } from "./TaskRow.js";

interface TaskListProps {
  projectKey: string;
  filter: TaskFilter;
  initialTasks: Task[];
  onFilterChange: (filter: TaskFilter) => void;
}

function withReplaced(tasks: Task[], updated: Task) {
  return tasks.map((task) => {
    if (task.id === updated.id) {
      return updated;
    }
    return task;
  });
}

// Completed tasks stay in view until the list is reloaded, like in Asana.
export function TaskList({ projectKey, filter, initialTasks, onFilterChange }: TaskListProps) {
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
    rename: (task: Task, title: string) =>
      attempt(async () => {
        replace(await updateTask(projectKey, task.number, { title }));
      }),
    remove: (task: Task) =>
      attempt(async () => {
        await deleteTask(projectKey, task.number);
        setTasks((current) => current.filter((item) => item.id !== task.id));
      }),
  };

  return (
    <div className="mx-6 space-y-3 md:mx-10">
      <div className="flex justify-end">
        <TaskFilterMenu filter={filter} onChange={onFilterChange} />
      </div>
      {failed && <Alert>Something went wrong. Reload the page and try again.</Alert>}
      <ul aria-label="Tasks" className="border-t border-border">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            projectKey={projectKey}
            onToggle={(target) => void actions.toggle(target)}
            onRename={(target, title) => void actions.rename(target, title)}
            onDelete={(target) => void actions.remove(target)}
          />
        ))}
        {filter !== "completed" && <AddTaskRow onAdd={actions.add} />}
      </ul>
    </div>
  );
}
