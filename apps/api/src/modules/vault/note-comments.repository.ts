import { and, asc, eq, noteComment, user, type Database } from "@devidian/db";
import {
  commentSpotSchema,
  type AddNoteCommentInput,
  type CommentSpot,
  type NoteComment,
} from "@devidian/shared";

export type StoredComment = Omit<NoteComment, "canEdit" | "canDelete">;

export interface NoteCommentsRepository {
  list: (noteId: string) => Promise<StoredComment[]>;
  find: (noteId: string, id: string) => Promise<StoredComment | undefined>;
  add: (noteId: string, authorId: string, comment: AddNoteCommentInput) => Promise<string>;
  edit: (id: string, text: string) => Promise<void>;
  resolve: (id: string, resolved: boolean) => Promise<void>;
  place: (id: string, spot: CommentSpot) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function createNoteCommentsRepository(db: Database): NoteCommentsRepository {
  async function select(where: ReturnType<typeof and>) {
    const rows = await db
      .select({
        id: noteComment.id,
        author: { id: user.id, name: user.name, image: user.image },
        text: noteComment.text,
        createdAt: noteComment.createdAt,
        editedAt: noteComment.editedAt,
        spot: noteComment.spot,
        replyToId: noteComment.replyToId,
        resolvedAt: noteComment.resolvedAt,
      })
      .from(noteComment)
      .leftJoin(user, eq(user.id, noteComment.authorId))
      .where(where)
      .orderBy(asc(noteComment.createdAt));
    return rows.map(({ resolvedAt, ...row }) => ({
      ...row,
      spot: commentSpotSchema.nullable().parse(row.spot),
      resolved: resolvedAt !== null,
      createdAt: row.createdAt.toISOString(),
      editedAt: row.editedAt?.toISOString() ?? null,
    }));
  }

  return {
    list: (noteId) => select(eq(noteComment.noteId, noteId)),
    find: async (noteId, id) =>
      (await select(and(eq(noteComment.noteId, noteId), eq(noteComment.id, id))))[0],
    add: async (noteId, authorId, comment) => {
      const [row] = await db
        .insert(noteComment)
        .values({ noteId, authorId, ...comment })
        .returning({ id: noteComment.id });
      if (!row) {
        throw new Error("Could not add the comment");
      }
      return row.id;
    },
    edit: async (id, text) => {
      await db
        .update(noteComment)
        .set({ text, editedAt: new Date() })
        .where(eq(noteComment.id, id));
    },
    resolve: async (id, resolved) => {
      let resolvedAt: Date | null = null;
      if (resolved) {
        resolvedAt = new Date();
      }
      await db.update(noteComment).set({ resolvedAt }).where(eq(noteComment.id, id));
    },
    place: async (id, spot) => {
      await db.update(noteComment).set({ spot }).where(eq(noteComment.id, id));
    },
    remove: async (id) => {
      await db.delete(noteComment).where(eq(noteComment.id, id));
    },
  };
}
