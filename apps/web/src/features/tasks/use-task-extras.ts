import {
  taskRef,
  type DependencyInput,
  type DuplicateTaskInput,
  type Person,
  type Task,
} from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useServerCopy } from "../../lib/live/use-server-copy.js";
import { uploadFile } from "../../lib/upload-file.js";
import { uploadUrl } from "./files/files.api.js";
import { createNamedProject } from "./new-project.js";
import type { ProjectInfo } from "./task-list-context.js";
import { createTask, updateTask } from "./tasks.api.js";
import {
  addDependency,
  duplicateTask,
  mergeTask,
  putInProject,
  removeDependency,
  setCollaborator,
  setLike,
  takeFromProject,
} from "./task-extras.api.js";

interface TaskExtrasInput {
  projects: Record<string, ProjectInfo>;
  userId: string;
  attempt: (action: () => Promise<void>) => Promise<void>;
  replace: (task: Task) => void;
  // Reads the view's tasks again, with new ones and without ones that left.
  refresh: () => Promise<void>;
}

function toggled<T>(list: T[], item: T, on: boolean) {
  const rest = list.filter((other) => other !== item);
  if (on) {
    return [...rest, item];
  }
  return rest;
}

// Changes to a task that reach further than the task itself: projects, people and other tasks.
export function useTaskExtras(input: TaskExtrasInput) {
  const { userId, attempt, replace, refresh } = input;
  const router = useRouter();
  const [projects, setProjects] = useServerCopy(input.projects);

  function thenRefresh(action: () => Promise<unknown>) {
    return attempt(async () => {
      await action();
      await refresh();
    });
  }

  async function newProject(name: string) {
    const {
      key,
      color,
      name: saved,
      isPrivate,
    } = await createNamedProject(name, userId, Object.keys(projects).length);
    const project = { key, color, name: saved, isPrivate };
    setProjects((current) => ({ ...current, [key]: project }));
    // Only the sidebar, as the view keeps its own tasks.
    void router.invalidate({ filter: ({ routeId }) => routeId === "/_app" });
    return project;
  }

  // Shows the change at once and puts the task back if saving fails.
  function optimistic(task: Task, changes: Partial<Task>, save: () => Promise<void>) {
    return attempt(async () => {
      replace({ ...task, ...changes });
      try {
        await save();
      } catch (error) {
        replace(task);
        throw error;
      }
    });
  }

  const actions = {
    reload: refresh,
    addToProject: (task: Task, projectKey: string) =>
      thenRefresh(() => putInProject(task.id, projectKey)),
    addToNewProject: (task: Task, name: string) =>
      thenRefresh(async () => {
        const project = await newProject(name);
        await putInProject(task.id, project.key);
      }),
    removeFromProject: (task: Task, projectKey: string) =>
      thenRefresh(() => takeFromProject(task.id, projectKey)),
    setProjectSection: (task: Task, projectKey: string, sectionId: string | null) =>
      thenRefresh(() => putInProject(task.id, projectKey, { sectionId })),
    // The subtasks become the project's tasks; the task itself stays as it is.
    convertToProject: (task: Task, subtasks: Task[]) =>
      thenRefresh(async () => {
        const project = await newProject(task.title.slice(0, 80));
        for (const subtask of subtasks) {
          await updateTask(subtask.projectKey, subtask.number, { parentId: null });
          await putInProject(subtask.id, project.key);
          // On its own a subtask is only in its own project, not in the task's other ones.
          if (task.projects.length > 0) {
            await takeFromProject(subtask.id, subtask.projectKey);
          }
        }
      }),
    toggleLike: (task: Task) => {
      const on = !task.likes.includes(userId);
      const likes = toggled(task.likes, userId, on);
      return optimistic(task, { likes }, () => setLike(task.id, on));
    },
    toggleCollaborator: (task: Task, person: Person) => {
      const on = !task.collaborators.some(({ id }) => id === person.id);
      const others = task.collaborators.filter(({ id }) => id !== person.id);
      const collaborators = toggled(others, person, on);
      return optimistic(task, { collaborators }, () => setCollaborator(task.id, person.id, on));
    },
    addCollaborators: (task: Task, people: Person[]) => {
      const collaborators = [...task.collaborators, ...people];
      return optimistic(task, { collaborators }, async () => {
        for (const person of people) {
          await setCollaborator(task.id, person.id, true);
        }
      });
    },
    addDependency: (task: Task, link: DependencyInput) =>
      thenRefresh(() => addDependency(task.id, link)),
    removeDependency: (task: Task, link: DependencyInput) =>
      thenRefresh(() => removeDependency(task.id, link)),
    duplicate: (task: Task, copy: DuplicateTaskInput) =>
      thenRefresh(() => duplicateTask(task.id, copy)),
    addCardImage: (task: Task, file: File) =>
      thenRefresh(async () => {
        const cardImage = await uploadFile(uploadUrl(task.id, file.name, "task"), file);
        await updateTask(task.projectKey, task.number, { cardImage });
      }),
    merge: (task: Task, intoId: string) => thenRefresh(() => mergeTask(task.id, intoId)),
    // For several tasks at once, in list order.
    moveAllToProject: (tasks: Task[], from: string, to: string) =>
      thenRefresh(async () => {
        for (const { id } of tasks) {
          await putInProject(id, to);
          await takeFromProject(id, from);
        }
      }),
    chain: (tasks: Task[]) =>
      thenRefresh(async () => {
        for (const [index, task] of tasks.entries()) {
          const before = tasks[index - 1];
          if (before && task.blockedBy.every(({ id }) => id !== before.id)) {
            await addDependency(task.id, { otherId: before.id, kind: "blockedBy" });
          }
        }
      }),
    mergeAll: (tasks: Task[], intoId: string) =>
      thenRefresh(async () => {
        for (const { id } of tasks) {
          await mergeTask(id, intoId);
        }
      }),
    // A new task in the same place that names the one it follows.
    followUp: (task: Task) =>
      thenRefresh(async () => {
        const own = task.projects.find(({ key }) => key === task.projectKey);
        const sectionId = own?.sectionId ?? null;
        const title = `Follow up on "${task.title}"`.slice(0, 500);
        const made = await createTask(task.projectKey, title, { sectionId });
        const ref = taskRef(task.projectKey, task.number);
        const description = `Follow-up to: ${window.location.origin}/tasks/${ref}`;
        await updateTask(made.projectKey, made.number, { description });
      }),
  };
  return { projects: Object.values(projects), actions };
}
