import {
  nextRepeat,
  type Label,
  type Person,
  type Project,
  type Section,
  type Task,
} from "@devidian/shared";
import { findSprint, type FakeSprint } from "./fake-sprints.js";

// The key of the test user's own tasks, which belong to no project they see.
export const PERSONAL_KEY = "ME";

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
  projects: Project[];
  tasks: FakeTask[];
  sections: FakeSection[];
  labels: FakeLabel[];
  sprints: FakeSprint[];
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
    startDate: null,
    dueTime: null,
    startTime: null,
    repeat: null,
    type: "task",
    approval: "pending",
    isPublic: false,
    // Only the projects besides its own; answers put that one in front.
    projects: [],
    sprint: null,
    collaborators: [],
    likes: [],
    commentCount: 0,
    attachmentCount: 0,
    cardImage: "board",
    images: [],
    blockedBy: [],
    blocking: [],
  };
}

export function nextNumber(tasks: FakeTask[], projectKey: string) {
  const numbers = tasks.filter((t) => t.projectKey === projectKey).map((t) => t.number);
  return Math.max(0, ...numbers) + 1;
}

// A task as the API answers it, with its own project in front of the others.
export function shownTask(state: FakeTasksState, task: FakeTask): Task {
  const own = state.projects.find(({ key }) => key === task.projectKey && key !== PERSONAL_KEY);
  if (!own || task.parentId) {
    return task;
  }
  const { key, name, color } = own;
  return { ...task, projects: [{ key, name, color, sectionId: task.sectionId }, ...task.projects] };
}

// The place a task has in one of its projects.
function inProjectView(task: Task, projectKey: string): Task {
  const linked = task.projects.find(({ key }) => key === projectKey);
  return { ...task, sectionId: linked?.sectionId ?? task.sectionId };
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
  const input = body as Partial<Task> & { title: string; sprintId?: string };
  const { title, sectionId = null, parentId = null, dueDate = null } = input;
  const task = {
    ...fakeTask(projectKey, nextNumber(state.tasks, projectKey), title),
    sectionId,
    parentId,
    dueDate,
    sprint: findSprint(state, projectKey, input.sprintId),
  };
  state.tasks.push(task);
  return Response.json(shownTask(state, task), { status: 201 });
}

interface TaskChanges {
  sprintId?: string | null;
  assigneeIds?: string[];
  labelIds?: string[];
}

function applyChanges(state: FakeTasksState, task: FakeTask, body: unknown, people: Person[]) {
  const { labels } = state;
  const { assigneeIds, labelIds, sprintId, ...changes } = body as TaskChanges & Partial<Task>;
  Object.assign(task, changes, { updatedAt: new Date().toISOString() });
  if (changes.completed !== undefined) {
    task.completedAt = completedAt(changes.completed);
  }
  if (changes.completed && task.repeat && task.dueDate) {
    const { repeat, dueDate, projectKey } = task;
    const next = fakeTask(projectKey, nextNumber(state.tasks, projectKey), task.title);
    state.tasks.push({ ...next, repeat, dueDate: nextRepeat(repeat, dueDate, dueDate) });
    task.repeat = null;
  }
  if (sprintId !== undefined) {
    task.sprint = findSprint(state, task.projectKey, sprintId);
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
  return Response.json(shownTask(state, task));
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
    const linked = state.tasks.filter((t) => t.projects.some(({ key }) => key === projectKey));
    const shown = [...inProject, ...linked].filter((t) => matchesFilter(t, query));
    return Response.json(shown.map((t) => inProjectView(shownTask(state, t), projectKey)));
  }
  const task = inProject.find((t) => String(t.number) === number);
  if (!task) {
    return Response.json({ message: "Task not found" }, { status: 404 });
  }
  if (method === "GET") {
    const subtasks = state.tasks.filter((t) => t.parentId === task.id);
    return Response.json({ task: shownTask(state, task), subtasks });
  }
  if (method === "DELETE") {
    state.tasks = state.tasks.filter((t) => t !== task && t.parentId !== task.id);
    return new Response(null, { status: 204 });
  }
  return applyChanges(state, task, body, people);
}
