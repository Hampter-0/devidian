import {
  taskFromSticky,
  type ChangeStickyBoardInput,
  type CreateStickyBoardInput,
  type MakeStickyTasksInput,
  type SessionUser,
  type StickyBoard,
  type StickyBoards,
  type StickyColor,
  type StickyNote,
  type TaskSticky,
  type UpdateStickyBoardInput,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TasksService } from "../tasks/tasks.service.js";
import type { StickiesRepository } from "./stickies.repository.js";

type Found<Result> = Promise<Result | undefined>;

export interface StickiesService {
  // Undefined, as with the others, for what this person can't see.
  list: (actor: SessionUser, key: string) => Found<StickyBoards>;
  get: (actor: SessionUser, key: string, id: string) => Found<StickyBoard>;
  create: (actor: SessionUser, key: string, input: CreateStickyBoardInput) => Found<StickyBoard>;
  update: (
    actor: SessionUser,
    key: string,
    id: string,
    changes: UpdateStickyBoardInput,
  ) => Found<StickyBoard>;
  remove: (actor: SessionUser, key: string, id: string) => Promise<boolean>;
  change: (
    actor: SessionUser,
    key: string,
    id: string,
    changes: ChangeStickyBoardInput,
  ) => Found<StickyBoard>;
  makeTasks: (
    actor: SessionUser,
    key: string,
    id: string,
    input: MakeStickyTasksInput,
  ) => Promise<StickyBoard | "invalid-sprint" | undefined>;
  setColors: (actor: SessionUser, key: string, colors: StickyColor[]) => Found<StickyColor[]>;
  // Where a task came from; null when it isn't from a note this person can see.
  ofTask: (actor: SessionUser, taskId: string) => Promise<TaskSticky | null>;
}

interface StickiesParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  stickies: StickiesRepository;
  tasks: Pick<TasksService, "create" | "update" | "remove">;
  access: Pick<TaskAccessRepository, "visible">;
}

// Boards belong to everyone who can see the project.
export function createStickiesService(parts: StickiesParts): StickiesService {
  const { projects, stickies, tasks, access } = parts;

  async function projectId(actor: SessionUser, key: string) {
    return (await projects.findVisible(actor.id, key.toUpperCase()))?.id;
  }

  async function locate(actor: SessionUser, key: string, id: string) {
    const project = await projectId(actor, key);
    if (!project) {
      return undefined;
    }
    return stickies.find(project, id);
  }

  // Does it and gives the board as it is then.
  async function thenShow(
    actor: SessionUser,
    key: string,
    id: string,
    action: () => Promise<void>,
  ): Found<StickyBoard> {
    const project = await projectId(actor, key);
    if (!project || !(await stickies.find(project, id))) {
      return undefined;
    }
    await action();
    return stickies.find(project, id);
  }

  async function makeTask(actor: SessionUser, key: string, note: StickyNote, sprintId?: string) {
    const { title, description } = taskFromSticky(note.text);
    const made = await tasks.create(actor, key, { title, sprintId });
    if (typeof made === "string") {
      return false;
    }
    if (!(await stickies.linkTask(note.id, made.id))) {
      // Someone else made one from it at the same moment.
      await tasks.remove(actor, key, made.number);
      return true;
    }
    if (description) {
      await tasks.update(actor, key, made.number, { description });
    }
    return true;
  }

  return {
    list: async (actor, key) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      const [boards, colors] = await Promise.all([stickies.list(id), stickies.colors(id)]);
      return { boards, colors };
    },
    get: locate,
    create: async (actor, key, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return stickies.find(id, await stickies.create(id, input));
    },
    update: (actor, key, id, changes) =>
      thenShow(actor, key, id, () => stickies.update(id, changes)),
    remove: async (actor, key, id) => {
      if (!(await locate(actor, key, id))) {
        return false;
      }
      await stickies.remove(id);
      return true;
    },
    change: (actor, key, id, changes) =>
      thenShow(actor, key, id, () => stickies.change(id, changes, actor.id)),
    makeTasks: async (actor, key, id, { noteIds, sprintId }) => {
      const board = await locate(actor, key, id);
      if (!board) {
        return undefined;
      }
      const notes = board.notes.filter(
        (note) => noteIds.includes(note.id) && !note.task && note.text.trim(),
      );
      for (const note of notes) {
        if (!(await makeTask(actor, key, note, sprintId ?? undefined))) {
          return "invalid-sprint";
        }
      }
      return locate(actor, key, id);
    },
    setColors: async (actor, key, colors) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      await stickies.setColors(id, colors);
      return stickies.colors(id);
    },
    ofTask: async (actor, taskId) => {
      if (!(await access.visible(actor.id, [taskId])).has(taskId)) {
        return null;
      }
      const sticky = await stickies.ofTask(taskId);
      if (!sticky || !(await projects.findVisible(actor.id, sticky.projectKey))) {
        return null;
      }
      return sticky;
    },
  };
}
