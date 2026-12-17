import type { Label, Person, Section, Task } from "@devidian/shared";

export interface FakeTask extends Task {
  projectKey: string;
}

export interface FakeSection extends Section {
  projectKey: string;
}

export interface FakeLabel extends Label {
  projectKey: string;
}

export interface FakeTasksState {
  tasks: FakeTask[];
  sections: FakeSection[];
  labels: FakeLabel[];
}

function completedAt(completed: boolean) {
  if (!completed) {
    return null;
  }
  return new Date().toISOString();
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
    parentId: null,
    position: number,
    title,
    description: "",
    completed,
    assignees: [],
    labels: [],
    dueDate: null,
    priority: "none",
    estimate: null,
    completedAt: completedAt(completed),
    createdById: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    fields: {},
    fieldLabels: {},
  };
}

function matchesFilter(task: Task, query: string) {
  if (task.parentId) {
    return true;
  }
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
  const { title, sectionId = null, parentId = null } = body as Partial<Task> & { title: string };
  const task = { ...fakeTask(projectKey, Math.max(0, ...numbers) + 1, title), sectionId, parentId };
  state.tasks.push(task);
  return Response.json(task, { status: 201 });
}

interface TaskChanges {
  assigneeIds?: string[];
  labelIds?: string[];
}

function applyChanges(task: FakeTask, body: unknown, people: Person[], labels: FakeLabel[]) {
  const { assigneeIds, labelIds, ...changes } = body as TaskChanges & Partial<Task>;
  Object.assign(task, changes, { updatedAt: new Date().toISOString() });
  if (changes.completed !== undefined) {
    task.completedAt = completedAt(changes.completed);
  }
  if (labelIds) {
    task.labels = labels
      .filter((label) => labelIds.includes(label.id))
      .map(({ id, name, color }) => ({ id, name, color }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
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
    state.tasks = state.tasks.filter((t) => t !== task && t.parentId !== task.id);
    return new Response(null, { status: 204 });
  }
  return applyChanges(task, body, people, state.labels);
}
