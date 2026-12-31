import {
  and,
  contains,
  eq,
  note,
  or,
  sql,
  user,
  type Database,
  type SQLWrapper,
} from "@devidian/db";
import {
  canvasSchema,
  notePropertiesSchema,
  renameLinks,
  type Canvas,
  type NoteProperty,
  type SaveNoteInput,
} from "@devidian/shared";
import { canvasText } from "./canvas-text.js";
import { keepVersion, lockNote } from "./keep-version.js";
import type { StoredEntry, StoredNote } from "./vault-view.js";

export interface NoteText extends StoredEntry {
  content: string;
}

interface NewNote {
  title: string;
  folderId: string | null;
  content?: string;
  properties?: NoteProperty[];
  canvas?: Canvas | null;
}

interface NoteChanges {
  title?: string;
  folderId?: string | null;
}

export interface NotesRepository {
  list: (vaultId: string) => Promise<StoredEntry[]>;
  find: (vaultId: string, id: string) => Promise<StoredNote | undefined>;
  // Undefined when the title is taken, as with an update.
  create: (vaultId: string, input: NewNote, userId: string) => Promise<string | undefined>;
  titleTaken: (vaultId: string, title: string, exceptId: string) => Promise<boolean>;
  // A new title also goes in the links of the other notes.
  update: (vaultId: string, before: StoredNote, changes: NoteChanges) => Promise<void>;
  // False when someone else saved it in the meantime.
  save: (vaultId: string, id: string, input: SaveNoteInput, userId: string) => Promise<boolean>;
  remove: (vaultId: string, id: string) => Promise<boolean>;
  withLinks: (vaultId: string) => Promise<NoteText[]>;
  // Those that may link to a note with this title: they have a link, and the title somewhere.
  mayLinkTo: (vaultId: string, title: string) => Promise<NoteText[]>;
  search: (vaultId: string, words: string) => Promise<NoteText[]>;
}

const entry = { id: note.id, title: note.title, folderId: note.folderId };
const text = { ...entry, content: note.content };
const byTitle = sql`lower(${note.title})`;

// Titles are written with a backslash before some characters.
const unescaped = (written: SQLWrapper) => sql`replace(${written}, '\\', '')`;

export function createNotesRepository(db: Database): NotesRepository {
  const inVault = (vaultId: string, id: string) => and(eq(note.vaultId, vaultId), eq(note.id, id));
  const hasLinks = (vaultId: string) =>
    and(eq(note.vaultId, vaultId), sql`strpos(${note.content}, '[') > 0`);

  return {
    list: (vaultId) =>
      db.select(entry).from(note).where(eq(note.vaultId, vaultId)).orderBy(byTitle),
    find: async (vaultId, id) => {
      const [row] = await db
        .select({
          ...entry,
          content: note.content,
          properties: note.properties,
          version: note.version,
          canvas: note.canvas,
          canvasVersion: note.canvasVersion,
          updatedAt: note.updatedAt,
          updatedBy: { id: user.id, name: user.name, image: user.image },
        })
        .from(note)
        .leftJoin(user, eq(user.id, note.updatedById))
        .where(inVault(vaultId, id));
      if (!row) {
        return undefined;
      }
      const properties = notePropertiesSchema.parse(row.properties);
      const canvas = canvasSchema.nullable().parse(row.canvas);
      return { ...row, properties, canvas, updatedAt: row.updatedAt.toISOString() };
    },
    create: async (vaultId, input, userId) => {
      const [row] = await db
        .insert(note)
        .values({ vaultId, ...input, createdById: userId, updatedById: userId })
        .onConflictDoNothing()
        .returning({ id: note.id });
      return row?.id;
    },
    titleTaken: async (vaultId, title, exceptId) => {
      const [row] = await db
        .select({ id: note.id })
        .from(note)
        .where(and(eq(note.vaultId, vaultId), eq(byTitle, title.toLowerCase())));
      return row !== undefined && row.id !== exceptId;
    },
    update: async (vaultId, before, changes) => {
      await db.transaction(async (tx) => {
        await tx
          .update(note)
          .set({ ...changes, updatedAt: new Date() })
          .where(inVault(vaultId, before.id));
        const { title } = changes;
        if (title === undefined || title === before.title) {
          return;
        }
        const linking = await tx.select(text).from(note).where(hasLinks(vaultId)).for("update");
        for (const { id, content } of linking) {
          const next = renameLinks(content, before.title, title);
          if (next !== content) {
            await tx
              .update(note)
              .set({ content: next, version: sql`${note.version} + 1`, updatedAt: note.updatedAt })
              .where(eq(note.id, id));
          }
        }
      });
    },
    save: async (vaultId, id, { content, version }, userId) => {
      return db.transaction(async (tx) => {
        const row = await lockNote(tx, vaultId, id);
        if (row?.version !== version) {
          return false;
        }
        await keepVersion(tx, row, userId);
        await tx
          .update(note)
          .set({ content, version: version + 1, updatedById: userId, updatedAt: new Date() })
          .where(eq(note.id, id));
        return true;
      });
    },
    remove: async (vaultId, id) => {
      const removed = await db.delete(note).where(inVault(vaultId, id)).returning({ id: note.id });
      return removed.length > 0;
    },
    mayLinkTo: (vaultId, title) =>
      db
        .select(text)
        .from(note)
        .where(
          and(hasLinks(vaultId), contains(unescaped(note.content), title.replaceAll("\\", ""))),
        )
        .orderBy(byTitle),
    withLinks: (vaultId) => db.select(text).from(note).where(hasLinks(vaultId)).orderBy(byTitle),
    search: (vaultId, words) => {
      const inTitle = contains(note.title, words);
      const inProperties = contains(
        sql`jsonb_path_query_array(${note.properties}, '$[*].value')::text`,
        words,
      );
      return db
        .select(text)
        .from(note)
        .where(
          and(
            eq(note.vaultId, vaultId),
            or(inTitle, contains(note.content, words), inProperties, contains(canvasText, words)),
          ),
        )
        .orderBy(sql`${inTitle} desc`, byTitle);
    },
  };
}
