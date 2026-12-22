import type { Task, TaskLink } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskAccessRepository } from "./task-access.repository.js";

type Projects = Pick<ProjectsRepository, "listVisible">;

export type TaskPresenter = (userId: string, tasks: Task[]) => Promise<Task[]>;

// Leaves out what the reader may not know about: projects and linked tasks they can't open.
export function createTaskPresenter(
  projects: Projects,
  access: Pick<TaskAccessRepository, "visible">,
): TaskPresenter {
  return async (userId, tasks) => {
    if (tasks.length === 0) {
      return [];
    }
    const [open, archived] = await Promise.all([
      projects.listVisible(userId, false),
      projects.listVisible(userId, true),
    ]);
    const keys = new Set([...open, ...archived].map((project) => project.key));
    const linked = tasks.flatMap((task) => [...task.blockedBy, ...task.blocking]);
    const visible = await access.visible(userId, [...new Set(linked.map((link) => link.id))]);
    const shown = (link: TaskLink) => visible.has(link.id);
    return tasks.map((task) => ({
      ...task,
      projects: task.projects.filter((project) => keys.has(project.key)),
      blockedBy: task.blockedBy.filter(shown),
      blocking: task.blocking.filter(shown),
    }));
  };
}
