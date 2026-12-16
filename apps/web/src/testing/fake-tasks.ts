import type { Task } from "@devidian/shared";

export interface FakeTask extends Task {
  projectKey: string;
}

export interface FakeTasksState {
  tasks: FakeTask[];
}

export function fakeTask(
  projectKey: string,
  number: number,
  title: string,
  completed = false,
): FakeTask {
  return {
    id: crypto.randomUUID(),
    projectKey,
    number,
    title,
    description: "",
    completed,
    createdAt: new Date().toISOString(),
  };
}

function matchesFilter(task: Task, query: string) {
  if (query.includes("filter=completed")) {
    return task.completed;
  }
  if (query.includes("filter=incomplete")) {
    return !task.completed;
  }
  return true;
}

function create(state: FakeTasksState, projectKey: string, body: unknown) {
  const numbers = state.tasks.filter((t) => t.projectKey === projectKey).map((t) => t.number);
  const task = fakeTask(projectKey, Math.max(0, ...numbers) + 1, (body as { title: string }).title);
  state.tasks.push(task);
  return Response.json(task, { status: 201 });
}

// Handles /api/projects/:key/tasks and /api/projects/:key/tasks/:number.
export function tasksResponse(
  state: FakeTasksState,
  projectKey: string,
  number: string | undefined,
  query: string,
  method: string,
  body: unknown,
) {
  const inProject = state.tasks.filter((t) => t.projectKey === projectKey);
  if (number === undefined && method === "POST") {
    return create(state, projectKey, body);
  }
  if (number === undefined) {
    return Response.json(inProject.filter((t) => matchesFilter(t, query)));
  }
  const task = inProject.find((t) => String(t.number) === number);
  if (!task) {
    return Response.json({ message: "Task not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.tasks = state.tasks.filter((t) => t !== task);
    return new Response(null, { status: 204 });
  }
  Object.assign(task, body);
  return Response.json(task);
}
