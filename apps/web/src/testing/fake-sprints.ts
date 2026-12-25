import type { Sprint } from "@devidian/shared";
import type { FakeTasksState } from "./fake-tasks.js";

export interface FakeSprint extends Sprint {
  projectKey: string;
}

export function fakeSprint(
  projectKey: string,
  name: string,
  changes: Partial<Sprint> = {},
): FakeSprint {
  return {
    id: crypto.randomUUID(),
    projectKey,
    name,
    goal: "",
    startDate: null,
    endDate: null,
    state: "planned",
    completedAt: null,
    planned: null,
    ...changes,
  };
}

// The sprint with this id, or the active one for "current".
export function findSprint(state: FakeTasksState, projectKey: string, id: unknown) {
  const own = state.sprints.filter((sprint) => sprint.projectKey === projectKey);
  return (
    own.find((item) => item.id === id || (id === "current" && item.state === "active")) ?? null
  );
}

function moveTasks(state: FakeTasksState, from: FakeSprint, to: FakeSprint | null, all: boolean) {
  for (const task of state.tasks.filter(({ sprint }) => sprint?.id === from.id)) {
    if (all || !task.completed) {
      task.sprint = to;
    }
  }
}

// Handles /api/projects/:key/sprints, /:id and /:id/start or /:id/complete.
export function sprintsResponse(
  state: FakeTasksState,
  projectKey: string,
  { id, action, method, body }: { id?: string; action?: string; method: string; body: unknown },
) {
  if (id === undefined && method === "POST") {
    const { name = "Sprint", ...input } = body as Partial<Sprint>;
    const made = fakeSprint(projectKey, name, input);
    state.sprints.push(made);
    return Response.json(made, { status: 201 });
  }
  if (id === undefined) {
    return Response.json(state.sprints.filter((sprint) => sprint.projectKey === projectKey));
  }
  const sprint = findSprint(state, projectKey, id);
  if (!sprint) {
    return Response.json({ message: "Sprint not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.sprints = state.sprints.filter((item) => item !== sprint);
    moveTasks(state, sprint, null, true);
    return new Response(null, { status: 204 });
  }
  if (action === "complete") {
    Object.assign(sprint, { state: "completed", completedAt: new Date().toISOString() });
    const { moveTo } = body as { moveTo: string | null };
    moveTasks(state, sprint, findSprint(state, projectKey, moveTo), false);
    return Response.json(sprint);
  }
  Object.assign(sprint, body);
  if (action === "start") {
    sprint.state = "active";
  }
  return Response.json(sprint);
}
