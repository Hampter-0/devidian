import type { FakeSection, FakeTasksState } from "./fake-tasks.js";

export function fakeSection(projectKey: string, name: string, position: number): FakeSection {
  return { id: crypto.randomUUID(), projectKey, name, position };
}

// Handles /api/projects/:key/sections and /api/projects/:key/sections/:id.
export function sectionsResponse(
  state: FakeTasksState,
  projectKey: string,
  id: string | undefined,
  method: string,
  body: unknown,
) {
  const inProject = state.sections.filter((section) => section.projectKey === projectKey);
  if (id === undefined && method === "POST") {
    const last = Math.max(0, ...inProject.map((section) => section.position));
    const { name, position = last + 1 } = body as { name: string; position?: number };
    const section = fakeSection(projectKey, name, position);
    state.sections.push(section);
    return Response.json(section, { status: 201 });
  }
  if (id === undefined) {
    return Response.json([...inProject].sort((a, b) => a.position - b.position));
  }
  const section = inProject.find((item) => item.id === id);
  if (!section) {
    return Response.json({ message: "Section not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.sections = state.sections.filter((item) => item !== section);
    for (const task of state.tasks.filter((item) => item.sectionId === id)) {
      task.sectionId = null;
    }
    return new Response(null, { status: 204 });
  }
  Object.assign(section, body);
  return Response.json(section);
}
