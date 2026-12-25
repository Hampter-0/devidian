import {
  taskFromSticky,
  type CreateStickyBoardInput,
  type MakeStickyTasksInput,
  type StickyBoard,
  type StickyColor,
  type StickyNote,
  type StickySection,
  type TaskSticky,
} from "@devidian/shared";
import { withChanges, type BoardChanges } from "../features/stickies/board/board-changes.js";
import { fakeTask, nextNumber, type FakeTask, type FakeTasksState } from "./fake-tasks.js";

export type FakeStickyBoard = Omit<StickyBoard, "colors">;

export interface FakeStickiesState {
  stickyBoards: FakeStickyBoard[];
  stickyColors: StickyColor[];
}

type State = FakeStickiesState & FakeTasksState;

const jane = { id: "user-1", name: "Jane Doe", image: null };

export function fakeStickyNote(text: string, changes: Partial<StickyNote> = {}): StickyNote {
  const id = crypto.randomUUID();
  return { id, text, color: "yellow", x: 20, y: 80, z: 1, author: jane, task: null, ...changes };
}

export function fakeStickySection(name: string, x = 0, actions = false): StickySection {
  return { id: crypto.randomUUID(), name, x, y: 0, width: 640, height: 720, actions };
}

export function fakeStickyBoard(
  name: string,
  changes: Partial<FakeStickyBoard> = {},
): FakeStickyBoard {
  return {
    id: crypto.randomUUID(),
    name,
    layout: "blank",
    updatedAt: new Date().toISOString(),
    noteCount: 0,
    handwriting: true,
    sections: [],
    notes: [],
    ...changes,
  };
}

export function stickyOf(state: State, task: FakeTask): TaskSticky | null {
  for (const { id, name, notes } of state.stickyBoards) {
    const note = notes.find((one) => one.task?.number === task.number);
    if (note) {
      return { projectKey: task.projectKey, boardId: id, boardName: name, noteId: note.id };
    }
  }
  return null;
}

function makeTasks(state: State, projectKey: string, board: FakeStickyBoard, body: unknown) {
  const { noteIds, sprintId } = body as MakeStickyTasksInput;
  const sprint = state.sprints.find(({ id }) => id === sprintId) ?? null;
  for (const note of board.notes.filter(({ id }) => noteIds.includes(id))) {
    const { title } = taskFromSticky(note.text);
    const number = nextNumber(state.tasks, projectKey);
    state.tasks.push({ ...fakeTask(projectKey, number, title), sprint });
    note.task = { projectKey, number, title, completed: false };
  }
}

function list(state: State, method: string, body: unknown) {
  if (method === "POST") {
    const { name, layout } = body as CreateStickyBoardInput;
    const board = fakeStickyBoard(name, { layout });
    state.stickyBoards.push(board);
    return Response.json({ ...board, colors: state.stickyColors }, { status: 201 });
  }
  const boards = state.stickyBoards.map(({ id, name, layout, handwriting, notes }) => ({
    id,
    name,
    layout,
    handwriting,
    noteCount: notes.length,
    updatedAt: new Date().toISOString(),
  }));
  return Response.json({ boards, colors: state.stickyColors });
}

// Handles /api/projects/:key/stickies and everything below it.
export function stickiesResponse(
  state: State,
  projectKey: string,
  url: string,
  method: string,
  body: unknown,
) {
  const [area, id, action] = url.split("/").slice(5);
  if (area === "colors") {
    state.stickyColors = body as StickyColor[];
    return Response.json(state.stickyColors);
  }
  if (id === undefined) {
    return list(state, method, body);
  }
  const board = state.stickyBoards.find((one) => one.id === id);
  if (!board) {
    return Response.json({ message: "Board not found" }, { status: 404 });
  }
  if (method === "DELETE") {
    state.stickyBoards = state.stickyBoards.filter((one) => one !== board);
    return new Response(null, { status: 204 });
  }
  if (method === "PATCH") {
    Object.assign(board, body);
  }
  if (action === "changes") {
    const { notes, sections } = withChanges({ ...board, colors: [] }, body as BoardChanges, jane);
    Object.assign(board, { notes, sections });
  }
  if (action === "tasks") {
    makeTasks(state, projectKey, board, body);
  }
  return Response.json({ ...board, colors: state.stickyColors });
}
