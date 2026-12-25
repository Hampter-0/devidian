import {
  and,
  asc,
  desc,
  eq,
  isNull,
  project,
  sql,
  stickyBoard,
  stickyNote,
  stickyPalette,
  stickySection,
  task,
  user,
  type Database,
} from "@devidian/db";
import {
  DEFAULT_STICKY_COLORS,
  stickyColorsSchema,
  stickyLayoutSchema,
  type ChangeStickyBoardInput,
  type CreateStickyBoardInput,
  type StickyBoard,
  type StickyBoardInfo,
  type StickyColor,
  type TaskSticky,
  type UpdateStickyBoardInput,
} from "@devidian/shared";
import { sectionsFor } from "./layouts.js";
import { saveChanges } from "./sticky-changes.js";

export interface StickiesRepository {
  list: (projectId: string) => Promise<StickyBoardInfo[]>;
  find: (projectId: string, id: string) => Promise<StickyBoard | undefined>;
  create: (projectId: string, input: CreateStickyBoardInput) => Promise<string>;
  update: (id: string, changes: UpdateStickyBoardInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
  change: (id: string, changes: ChangeStickyBoardInput, userId: string) => Promise<void>;
  colors: (projectId: string) => Promise<StickyColor[]>;
  setColors: (projectId: string, colors: StickyColor[]) => Promise<void>;
  // False when the note has a task already.
  linkTask: (noteId: string, taskId: string) => Promise<boolean>;
  // The note a task was made from, with the project its board is in.
  ofTask: (taskId: string) => Promise<TaskSticky | undefined>;
}

export function createStickiesRepository(db: Database): StickiesRepository {
  async function boards(projectId: string) {
    const rows = await db
      .select({ board: stickyBoard, noteCount: sql<number>`count(${stickyNote.id})::int` })
      .from(stickyBoard)
      .leftJoin(
        stickyNote,
        and(eq(stickyNote.boardId, stickyBoard.id), isNull(stickyNote.removedAt)),
      )
      .where(eq(stickyBoard.projectId, projectId))
      .groupBy(stickyBoard.id)
      .orderBy(desc(stickyBoard.updatedAt), asc(stickyBoard.id));
    return rows.map(({ board, noteCount }) => ({
      id: board.id,
      name: board.name,
      layout: stickyLayoutSchema.catch("blank").parse(board.layout),
      handwriting: board.handwriting,
      noteCount,
      updatedAt: board.updatedAt.toISOString(),
    }));
  }

  async function colors(projectId: string) {
    const [row] = await db
      .select()
      .from(stickyPalette)
      .where(eq(stickyPalette.projectId, projectId));
    return stickyColorsSchema.catch(DEFAULT_STICKY_COLORS).parse(row?.colors);
  }

  async function notesOf(boardId: string) {
    const rows = await db
      .select({
        note: stickyNote,
        author: { id: user.id, name: user.name, image: user.image },
        task: {
          projectKey: project.key,
          number: task.number,
          title: task.title,
          completedAt: task.completedAt,
        },
      })
      .from(stickyNote)
      .leftJoin(user, eq(user.id, stickyNote.authorId))
      .leftJoin(task, eq(task.id, stickyNote.taskId))
      .leftJoin(project, eq(project.id, task.projectId))
      .where(and(eq(stickyNote.boardId, boardId), isNull(stickyNote.removedAt)))
      .orderBy(asc(stickyNote.createdAt), asc(stickyNote.id));
    return rows.map(({ note, author, task: linked }) => {
      const { id, text, color, x, y, z } = note;
      const { projectKey, number, title, completedAt } = linked;
      let own = null;
      if (projectKey && number !== null && title !== null) {
        own = { projectKey, number, title, completed: completedAt !== null };
      }
      return { id, text, color, x, y, z, author, task: own };
    });
  }

  return {
    list: boards,
    find: async (projectId, id) => {
      const board = (await boards(projectId)).find((one) => one.id === id);
      if (!board) {
        return undefined;
      }
      const [sections, notes, palette] = await Promise.all([
        db
          .select({
            id: stickySection.id,
            name: stickySection.name,
            x: stickySection.x,
            y: stickySection.y,
            width: stickySection.width,
            height: stickySection.height,
            actions: stickySection.actions,
          })
          .from(stickySection)
          .where(and(eq(stickySection.boardId, id), isNull(stickySection.removedAt)))
          .orderBy(asc(stickySection.createdAt), asc(stickySection.x)),
        notesOf(id),
        colors(projectId),
      ]);
      return { ...board, sections, notes, colors: palette };
    },
    create: (projectId, { name, layout }) =>
      db.transaction(async (tx) => {
        const [made] = await tx
          .insert(stickyBoard)
          .values({ projectId, name, layout })
          .returning({ id: stickyBoard.id });
        if (!made) {
          throw new Error("Could not make the board");
        }
        const sections = sectionsFor(layout).map((one) => ({ ...one, boardId: made.id }));
        if (sections.length > 0) {
          await tx.insert(stickySection).values(sections);
        }
        return made.id;
      }),
    update: async (id, changes) => {
      await db
        .update(stickyBoard)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(stickyBoard.id, id));
    },
    remove: async (id) => {
      await db.delete(stickyBoard).where(eq(stickyBoard.id, id));
    },
    change: (id, changes, userId) =>
      db.transaction((tx) => saveChanges(tx, id, changes, userId, new Date())),
    colors,
    setColors: async (projectId, picked) => {
      await db
        .insert(stickyPalette)
        .values({ projectId, colors: picked })
        .onConflictDoUpdate({ target: stickyPalette.projectId, set: { colors: picked } });
    },
    linkTask: async (noteId, taskId) => {
      const linked = await db
        .update(stickyNote)
        .set({ taskId })
        .where(and(eq(stickyNote.id, noteId), isNull(stickyNote.taskId)))
        .returning({ id: stickyNote.id });
      return linked.length > 0;
    },
    ofTask: async (taskId) => {
      const [row] = await db
        .select({
          projectKey: project.key,
          boardId: stickyBoard.id,
          boardName: stickyBoard.name,
          noteId: stickyNote.id,
        })
        .from(stickyNote)
        .innerJoin(stickyBoard, eq(stickyBoard.id, stickyNote.boardId))
        .innerJoin(project, eq(project.id, stickyBoard.projectId))
        .where(and(eq(stickyNote.taskId, taskId), isNull(stickyNote.removedAt)));
      return row;
    },
  };
}
