import type { Person, Section, Task } from "@devidian/shared";

export interface FakeTask extends Task {
  projectKey: string;
}

export interface FakeSection extends Section {
  projectKey: string;
}

export interface FakeTasksState {
  tasks: FakeTask[];
  sections: FakeSection[];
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
    sectionId: null,
    position: number,
    title,
    description: "",
    completed,
    assignees: [],
    dueDate: null,
    priority: "none",
    estimate: null,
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
  const { title, sectionId = null } = body as { title: string; sectionId?: string | null };
  const task = { ...fakeTask(projectKey, Math.max(0, ...numbers) + 1, title), sectionId };
  state.tasks.push(task);
  return Response.json(task, { status: 201 });
}

interface TaskChanges {
  assigneeIds?: string[];
}

function applyChanges(task: FakeTask, body: unknown, people: Person[]) {
  const { assigneeIds, ...changes } = body as TaskChanges;
  Object.assign(task, changes);
  if (assigneeIds) {
    task.assignees = people
      .filter((person) => assigneeIds.includes(person.id))
      .sort((a, b) => assigneeIds.indexOf(a.id) - assigneeIds.indexOf(b.id));
  }
  return Response.json(task);
}

export interface TasksRequest {
  projectKey: string;
  number: string | undefined;
  query: string;
  method: string;
  body: unknown;
  people: Person[];
}

// Handles /api/projects/:key/tasks and /api/projects/:key/tasks/:number.
export function tasksResponse(
  state: FakeTasksState,
  { projectKey, number, query, method, body, people }: TasksRequest,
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
  return applyChanges(task, body, people);
}
