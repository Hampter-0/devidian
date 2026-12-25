import type { Person, ProjectTemplate } from "@devidian/shared";

export interface FakeTemplatesState {
  templates: ProjectTemplate[];
}

export function fakeTemplate(name: string, changes: Partial<ProjectTemplate> = {}) {
  const template: ProjectTemplate = {
    id: crypto.randomUUID(),
    name,
    description: "",
    shared: false,
    color: "#22c55e",
    parts: ["sections", "tasks"],
    counts: { sections: 2, labels: 0, fields: 0, tasks: 1, notes: 0, files: 0, meetings: 0 },
    variables: [],
    createdBy: null,
    updatedAt: new Date().toISOString(),
    canManage: true,
    ...changes,
  };
  return template;
}

export function templatesResponse(
  state: FakeTemplatesState,
  me: Person,
  url: string,
  method: string,
  body: unknown,
) {
  if (!url.startsWith("/api/project-templates")) {
    return undefined;
  }
  const template = state.templates.find(({ id }) => url.includes(id));
  if (method === "GET") {
    return Response.json(state.templates);
  }
  if (method === "POST") {
    const input = body as Pick<ProjectTemplate, "name" | "description" | "shared" | "parts">;
    const made = fakeTemplate(input.name, { ...input, createdBy: me });
    state.templates.push(made);
    return Response.json(made, { status: 201 });
  }
  if (!template) {
    return Response.json({ message: "Template not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.templates = state.templates.filter((other) => other !== template);
    return new Response(null, { status: 204 });
  }
  const { projectKey: _projectKey, ...changes } = body as Partial<ProjectTemplate> & {
    projectKey?: string;
  };
  Object.assign(template, changes);
  return Response.json(template);
}
