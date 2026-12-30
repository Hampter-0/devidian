import { canvasSchema, taskSchema, type LivePointer } from "@devidian/shared";
import { z } from "zod";

interface WorkPlace {
  place: string;
  at?: LivePointer;
}

const NOTE = /\/notes\/([0-9a-f-]{36})(?:\/|$)/;
const PROJECT = /^\/api\/projects\/([A-Za-z][A-Za-z0-9]*)(?:\/|$)/;
// A bit inside the corner of what it drew.
const INSIDE = 60;

const oneTaskSchema = taskSchema.pick({ id: true, projectKey: true, number: true });
// A task on its own, or with what the page of one shows around it.
const taskAnswerSchema = z.union([
  z.object({ task: oneTaskSchema }).transform(({ task }) => task),
  oneTaskSchema,
]);
const drawnSchema = z.object({ canvas: canvasSchema });

function onNote(id: string, path: string, answer: unknown): WorkPlace {
  const place = `note:${id}`;
  const last = drawnSchema.safeParse(answer).data?.canvas.nodes.at(-1);
  if (!last || !path.endsWith("/canvas")) {
    return { place };
  }
  return { place, at: { x: last.x + INSIDE, y: last.y + INSIDE } };
}

function inProject(key: string, answer: unknown): WorkPlace {
  const task = taskAnswerSchema.safeParse(answer).data;
  const place = `project:${key.toUpperCase()}`;
  if (!task) {
    return { place };
  }
  return { place, at: { task: task.id, x: 0.3, y: 0.5 } };
}

// The pages where people see an assistant at work, from what it asked of the API and what it got.
export function workPlaces(url: string, answer: unknown): WorkPlace[] {
  const [path = ""] = url.split("?");
  const places: WorkPlace[] = [];
  const note = NOTE.exec(path)?.[1];
  const project = PROJECT.exec(path)?.[1];
  if (note) {
    places.push(onNote(note, path, answer));
  }
  if (project) {
    places.push(inProject(project, answer));
  }
  return places;
}
