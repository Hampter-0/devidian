import type { MyTask, Person } from "@devidian/shared";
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

// Like the API: the task and its subtasks get new numbers and lose the old project's labels.
function moveToProject(state: FakeProjectsState, me: Person, taskId: string, projectKey: string) {
  const main = state.tasks.find((task) => task.id === taskId);
  if (main?.projectKey === PERSONAL_KEY && !main.assignees.some((person) => person.id === me.id)) {
    main.assignees = [...main.assignees, me];
  }
  const moving = state.tasks.filter((task) => task.id === taskId || task.parentId === taskId);
  for (const task of moving) {
    const numbers = state.tasks
      .filter((item) => item.projectKey === projectKey)
      .map((item) => item.number);
    Object.assign(task, {
      projectKey,
      number: Math.max(0, ...numbers) + 1,
      labels: [],
      sectionId: null,
    });
  }
  return new Response(null, { status: 204 });
}

// My tasks, its placements and the personal project's own routes.
export function myTasksResponse(
  state: FakeProjectsState,
  user: { id: string; name: string; image?: string | null },
  url: string,
  method: string,
  body: unknown,
) {
  const userId = user.id;
  const me = { id: user.id, name: user.name, image: user.image ?? null };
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
  if (path.startsWith("/api/my-tasks/projects/")) {
    const { projectKey } = body as { projectKey: string };
    return moveToProject(state, me, path.split("/").at(-1) ?? "", projectKey);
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
