import type { MyTask } from "@devidian/shared";
import { fakeProject, projectsResponse, type FakeProjectsState } from "./fake-projects.js";

// The key of the test user's own tasks, which belong to no project they see.
export const PERSONAL_KEY = "ME";

function personalProject(userId: string) {
  return fakeProject("My tasks", PERSONAL_KEY, { memberIds: [userId] });
}

function listMine(state: FakeProjectsState, userId: string, query: string) {
  return state.tasks.flatMap((task): MyTask[] => {
    const shown = query.includes("filter=all") || task.parentId !== null || !task.completed;
    if (!shown) {
      return [];
    }
    if (task.projectKey === PERSONAL_KEY) {
      return [{ ...task, project: null }];
    }
    const project = state.projects.find((item) => item.key === task.projectKey && !item.archived);
    const assigned = task.assignees.some((person) => person.id === userId);
    if (!project || !assigned) {
      return [];
    }
    const info = { key: project.key, name: project.name, color: project.color };
    return [{ ...task, project: info }];
  });
}

// My tasks, its placements and the personal project's own routes.
export function myTasksResponse(
  state: FakeProjectsState,
  userId: string,
  url: string,
  method: string,
  body: unknown,
) {
  const [path = "", query = ""] = url.split("?");
  if (path === "/api/my-tasks") {
    return Response.json({ personalKey: PERSONAL_KEY, tasks: listMine(state, userId, query) });
  }
  if (path.startsWith("/api/my-tasks/places/")) {
    const task = state.tasks.find((item) => item.id === path.split("/").at(-1));
    if (!task) {
      return Response.json({ message: "Task not found" }, { status: 404 });
    }
    Object.assign(task, body);
    return new Response(null, { status: 204 });
  }
  if (path.startsWith(`/api/projects/${PERSONAL_KEY}/`)) {
    const personal = new Proxy(state, {
      get: (target, property) => {
        if (property === "projects") {
          return [personalProject(userId)];
        }
        return Reflect.get(target, property) as unknown;
      },
    });
    return projectsResponse(personal, userId, url, method, body);
  }
  return undefined;
}
