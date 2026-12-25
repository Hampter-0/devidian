import type { SavedView, Task } from "@devidian/shared";
import { PERSONAL_KEY, shownTask } from "./fake-tasks.js";
import type { FakeProjectsState } from "./fake-projects.js";

export interface FakeViewsState {
  views: SavedView[];
}

export function fakeView(name: string, changes: Partial<SavedView> = {}): SavedView {
  return {
    id: crypto.randomUUID(),
    name,
    layout: "list",
    settings: {},
    shared: false,
    createdBy: null,
    canManage: true,
    ...changes,
  };
}

function allTasks(state: FakeProjectsState): Task[] {
  return state.tasks
    .filter(({ projectKey }) => projectKey !== PERSONAL_KEY)
    .map((task) => ({ ...shownTask(state, task), sectionId: null }));
}

// Saved views and the tasks of every project.
export function viewsResponse(
  state: FakeProjectsState & FakeViewsState,
  url: string,
  method: string,
  body: unknown,
) {
  if (!url.startsWith("/api/views")) {
    return undefined;
  }
  if (url.startsWith("/api/views/tasks")) {
    return Response.json({ personalKey: PERSONAL_KEY, tasks: allTasks(state) });
  }
  if (method === "GET") {
    return Response.json(state.views);
  }
  if (method === "POST") {
    const input = body as Partial<SavedView> & { name: string };
    const made = fakeView(input.name, input);
    state.views = [...state.views, made];
    return Response.json(made, { status: 201 });
  }
  const view = state.views.find(({ id }) => url.endsWith(id));
  if (!view) {
    return Response.json({ message: "View not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.views = state.views.filter((other) => other !== view);
    return new Response(null, { status: 204 });
  }
  Object.assign(view, body);
  return Response.json(view);
}
