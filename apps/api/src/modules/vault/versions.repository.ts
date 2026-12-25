import { and, desc, eq, lt, note, noteVersion, sql, user, type Database } from "@devidian/db";
import { canvasSchema, type NoteVersion, type OpenNoteVersion } from "@devidian/shared";
import { addVersion, lockNote } from "./keep-version.js";

export interface VersionsRepository {
  // The newest first.
  list: (noteId: string) => Promise<NoteVersion[]>;
  find: (noteId: string, id: string) => Promise<OpenNoteVersion | undefined>;
  // Keeps how the note is now as a version too. False when it is gone.
  restore: (vaultId: string, noteId: string, id: string, userId: string) => Promise<boolean>;
  // Leaves one a day of what is older than the first moment, and nothing from before the second.
  thinOut: (daily: Date, gone: Date) => Promise<void>;
}

const about = {
  id: noteVersion.id,
  savedAt: noteVersion.savedAt,
  author: { id: user.id, name: user.name, image: user.image },
};

export function createVersionsRepository(db: Database): VersionsRepository {
  const ofNote = (noteId: string, id: string) =>
    and(eq(noteVersion.noteId, noteId), eq(noteVersion.id, id));

  return {
    list: async (noteId) => {
      const rows = await db
        .select(about)
        .from(noteVersion)
        .leftJoin(user, eq(user.id, noteVersion.authorId))
        .where(eq(noteVersion.noteId, noteId))
        .orderBy(desc(noteVersion.keptAt), desc(noteVersion.id));
      return rows.map((row) => ({ ...row, savedAt: row.savedAt.toISOString() }));
    },
    find: async (noteId, id) => {
      const [row] = await db
        .select({ ...about, content: noteVersion.content, canvas: noteVersion.canvas })
        .from(noteVersion)
        .leftJoin(user, eq(user.id, noteVersion.authorId))
        .where(ofNote(noteId, id));
      if (!row) {
        return undefined;
      }
      const canvas = canvasSchema.nullable().parse(row.canvas);
      return { ...row, canvas, savedAt: row.savedAt.toISOString() };
    },
    restore: (vaultId, noteId, id, userId) =>
      db.transaction(async (tx) => {
        const row = await lockNote(tx, vaultId, noteId);
        const [version] = await tx.select().from(noteVersion).where(ofNote(noteId, id));
        if (!row || !version) {
          return false;
        }
        const now = new Date();
        await addVersion(tx, row, now);
        await tx
          .update(note)
          .set({
            content: version.content,
            canvas: version.canvas,
            version: row.version + 1,
            canvasVersion: row.canvasVersion + 1,
            updatedById: userId,
            updatedAt: now,
          })
          .where(eq(note.id, noteId));
        return true;
      }),
    thinOut: async (daily, gone) => {
      await db.delete(noteVersion).where(lt(noteVersion.keptAt, gone));
      await db.execute(sql`
        delete from ${noteVersion} where ${noteVersion.id} in (
          select id from (
            select id, row_number() over (
              partition by note_id, date_trunc('day', kept_at at time zone 'UTC')
              order by kept_at desc, id desc
            ) as place
            from ${noteVersion}
            where kept_at < ${daily.toISOString()}::timestamptz
          ) as older
          where place > 1
        )`);
    },
  };
}
