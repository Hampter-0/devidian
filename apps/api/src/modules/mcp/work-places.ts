import { canvasSchema, taskSchema, type AssistantWork, type LivePointer } from "@devidian/shared";
import { z } from "zod";
import { boardWork } from "./board-work.js";

interface WorkPlace {
  place: string;
  at?: LivePointer;
  work?: AssistantWork;
}

const NOTE = /\/notes\/([0-9a-f-]{36})(?:\/|$)/;
const PROJECT = /^\/api\/projects\/([A-Za-z][A-Za-z0-9]*)(?:\/|$)/;
const FIELD = /\/fields\/[^/]+$/;
const PARTS: Partial<Record<string, string>> = {
  description: "description",
  assigneeIds: "assignees",
  startDate: "due date",
  dueDate: "due date",
  labelIds: "labels",
  priority: "priority",
  sprintId: "sprint",
  estimate: "estimate",
  completed: "header",
};
// A bit inside the corner of what it drew.
const INSIDE = 60;

const oneTaskSchema = taskSchema.pick({ id: true, projectKey: true, number: true });
// A task on its own, or with what the page of one shows around it.
const taskAnswerSchema = z.union([
  z.object({ task: oneTaskSchema }).transform(({ task }) => task),
  oneTaskSchema,
]);
const madeSchema = z.object({ id: z.uuid() });
const drawnSchema = z.object({ canvas: canvasSchema });

type Spot = Pick<WorkPlace, "at" | "work">;

function onNote(path: string, answer: unknown): Spot | undefined {
  // A new one only has its id in the answer.
  if (path.endsWith("/notes")) {
    const made = madeSchema.safeParse(answer).data;
    return made && { work: { note: made.id } };
  }
  const note = NOTE.exec(path)?.[1];
  if (!note) {
    return undefined;
  }
  const last = drawnSchema.safeParse(answer).data?.canvas.nodes.at(-1);
  if (last && path.endsWith("/canvas")) {
    const at = { x: last.x + INSIDE, y: last.y + INSIDE };
    return { at, work: { note, view: "canvas", drawing: last.id } };
  }
  if (path.endsWith("/content")) {
    return { work: { note, view: "note" } };
  }
  return { work: { note } };
}

type FoundTask = z.infer<typeof oneTaskSchema>;

// Where in an opened task you see what was changed.
function changedPart(url: string, sent: object = {}) {
  if (FIELD.test(url)) {
    return "projects";
  }
  return Object.keys(sent).flatMap((key) => PARTS[key] ?? [])[0] ?? "title";
}

function onTask({ id, number }: FoundTask, part: string): Spot {
  return { at: { task: id, part, x: 0.3, y: 0.5 }, work: { task: number } };
}

// The pages where people see an assistant at work, from what it asked of the API and what it got.
export function createWorkPlaces() {
  let last: FoundTask | undefined;

  return (url: string, answer: unknown, sent?: object): WorkPlace[] => {
    const [path = ""] = url.split("?");
    // A comment doesn't tell which project it is in, but the task was opened right before.
    if (last && path === `/api/tasks/${last.id}/comments`) {
      return [{ place: `project:${last.projectKey}`, ...onTask(last, "comment") }];
    }
    const places: WorkPlace[] = [];
    const onNotes = onNote(path, answer);
    const project = PROJECT.exec(path)?.[1];
    if (onNotes?.work && "note" in onNotes.work) {
      places.push({ place: `note:${onNotes.work.note}`, ...onNotes });
    }
    const onBoard = boardWork(path, answer, sent);
    if (project && onBoard) {
      const { board, at, work } = onBoard;
      const key = project.toUpperCase();
      return [
        { place: `board:${key}:${board}`, at, work },
        { place: `project:${key}`, work },
      ];
    }
    if (project) {
      const task = taskAnswerSchema.safeParse(answer).data;
      last = task ?? last;
      // Where it is on a canvas means nothing on the tasks of the project.
      const spot =
        (onNotes && { work: onNotes.work }) ?? (task && onTask(task, changedPart(path, sent)));
      places.push({ place: `project:${project.toUpperCase()}`, ...spot });
    }
    return places;
  };
}
