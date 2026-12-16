import type { FakeLabel, FakeTasksState } from "./fake-tasks.js";

export function fakeLabel(projectKey: string, name: string, color = "#7c5cff"): FakeLabel {
  return { id: crypto.randomUUID(), projectKey, name, color };
}

function withoutProject({ id, name, color }: FakeLabel) {
  return { id, name, color };
}

// Handles /api/projects/:key/labels and /api/projects/:key/labels/:id.
export function labelsResponse(
  state: FakeTasksState,
  projectKey: string,
  id: string | undefined,
  method: string,
  body: unknown,
) {
  const inProject = state.labels.filter((label) => label.projectKey === projectKey);
  if (id === undefined && method === "POST") {
    const { name, color } = body as { name: string; color: string };
    const label = fakeLabel(projectKey, name, color);
    state.labels.push(label);
    return Response.json(withoutProject(label), { status: 201 });
  }
  if (id === undefined) {
    return Response.json(inProject.map(withoutProject));
  }
  const label = inProject.find((item) => item.id === id);
  if (!label) {
    return Response.json({ message: "Label not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.labels = state.labels.filter((item) => item !== label);
    for (const task of state.tasks) {
      task.labels = task.labels.filter((item) => item.id !== id);
    }
    return new Response(null, { status: 204 });
  }
  Object.assign(label, body);
  return Response.json(withoutProject(label));
}
