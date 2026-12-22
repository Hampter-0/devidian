import type { Field, FieldOption, FieldType, FieldValue } from "@devidian/shared";
import { shownTask, type FakeTasksState } from "./fake-tasks.js";

export interface FakeField extends Field {
  projectKeys: string[];
}

export interface FakeFieldsState extends FakeTasksState {
  fields: FakeField[];
}

export function fakeField(
  projectKey: string,
  name: string,
  type: FieldType,
  changes: Partial<Field> = {},
): FakeField {
  return {
    id: crypto.randomUUID(),
    name,
    description: null,
    type,
    config: {},
    options: [],
    inLibrary: false,
    notify: false,
    projectKeys: [projectKey],
    ...changes,
  };
}

export function fakeOption(name: string, color = "#22c55e"): FieldOption {
  return { id: crypto.randomUUID(), name, color };
}

function shown({ projectKeys: _keys, ...field }: FakeField): Field {
  return field;
}

function withOptionIds(options: { id?: string; name: string; color: string }[] = []) {
  return options.map((option) => ({ ...option, id: option.id ?? crypto.randomUUID() }));
}

// Like the API, an ID field numbers the project's tasks straight away.
function numberTasks(state: FakeFieldsState, projectKey: string, field: FakeField) {
  const tasks = state.tasks.filter((task) => task.projectKey === projectKey);
  for (const task of tasks.sort((a, b) => a.number - b.number)) {
    task.fields = { ...task.fields, [field.id]: task.number };
  }
}

function create(state: FakeFieldsState, projectKey: string, body: unknown) {
  const input = body as Field & { options?: { id?: string; name: string; color: string }[] };
  const field = fakeField(projectKey, input.name, input.type, {
    description: input.description ?? null,
    config: input.config,
    options: withOptionIds(input.options),
    inLibrary: input.inLibrary,
    notify: input.notify,
  });
  state.fields.push(field);
  if (field.type === "id") {
    numberTasks(state, projectKey, field);
  }
  return Response.json(shown(field), { status: 201 });
}

// Handles /api/projects/:key/fields and /api/projects/:key/fields/:id.
export function projectFieldsResponse(
  state: FakeFieldsState,
  projectKey: string,
  id: string | undefined,
  method: string,
  body: unknown,
) {
  if (id === undefined && method === "POST") {
    return create(state, projectKey, body);
  }
  if (id === undefined) {
    const own = state.fields.filter((field) => field.projectKeys.includes(projectKey));
    return Response.json(own.map(shown));
  }
  const field = state.fields.find((item) => item.id === id);
  if (!field) {
    return Response.json({ message: "Field not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    field.projectKeys = field.projectKeys.filter((key) => key !== projectKey);
    return new Response(null, { status: 204 });
  }
  field.projectKeys = [...field.projectKeys.filter((key) => key !== projectKey), projectKey];
  return Response.json(shown(field));
}

function choices(state: FakeFieldsState, query: string) {
  const needle = new URLSearchParams(query).get("q")?.toLowerCase() ?? "";
  const found = state.tasks
    .map((task) => ({
      id: task.id,
      label: `${task.projectKey}-${String(task.number)} ${task.title}`,
    }))
    .filter((choice) => choice.label.toLowerCase().includes(needle));
  return found.slice(0, 20);
}

// Handles /api/fields/library, /api/fields/choices and /api/fields/:id.
export function fieldsResponse(state: FakeFieldsState, url: string, method: string, body: unknown) {
  const [path = "", query = ""] = url.split("?");
  if (!path.startsWith("/api/fields")) {
    return undefined;
  }
  if (path === "/api/fields/library") {
    const needle = new URLSearchParams(query).get("q")?.toLowerCase() ?? "";
    const found = state.fields.filter(
      (field) => field.inLibrary && field.name.toLowerCase().includes(needle),
    );
    return Response.json(found.map(shown));
  }
  if (path === "/api/fields/choices") {
    return Response.json(choices(state, query));
  }
  const field = state.fields.find((item) => item.id === path.split("/").at(-1));
  if (!field || method !== "PATCH") {
    return Response.json({ message: "Field not found" }, { status: 404 });
  }
  const changes = body as Partial<Field> & {
    options?: { id?: string; name: string; color: string }[];
  };
  Object.assign(field, changes, { options: withOptionIds(changes.options ?? field.options) });
  return Response.json(shown(field));
}

// Handles PUT /api/projects/:key/tasks/:number/fields/:fieldId.
export function fieldValueResponse(
  state: FakeFieldsState,
  projectKey: string,
  number: number,
  fieldId: string,
  body: unknown,
) {
  const task = state.tasks.find((item) => item.projectKey === projectKey && item.number === number);
  if (!task) {
    return Response.json({ message: "Task not found" }, { status: 404 });
  }
  const { value } = body as { value: FieldValue };
  const fields = Object.fromEntries(Object.entries(task.fields).filter(([id]) => id !== fieldId));
  if (value !== null) {
    fields[fieldId] = value;
  }
  const labels = { ...task.fieldLabels };
  for (const choice of choices(state, "")) {
    if (Array.isArray(value) && value.includes(choice.id)) {
      labels[choice.id] = choice.label;
    }
  }
  Object.assign(task, { fields, fieldLabels: labels });
  return Response.json(shownTask(state, task));
}
