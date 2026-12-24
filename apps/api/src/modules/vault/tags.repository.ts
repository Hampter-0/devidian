import { and, eq, note, sql, type Database } from "@devidian/db";
import {
  notePropertiesSchema,
  renamedTag,
  renameTagIn,
  uniqueTags,
  type NoteProperty,
  type SavePropertiesInput,
} from "@devidian/shared";

export interface TaggedNote {
  id: string;
  folderId: string | null;
  content: string;
  properties: NoteProperty[];
}

export interface TagsRepository {
  // The notes that have properties, or a # that can start a tag.
  list: (vaultId: string) => Promise<TaggedNote[]>;
  // False when someone else changed them in the meantime.
  saveProperties: (
    vaultId: string,
    id: string,
    input: SavePropertiesInput,
    userId: string,
  ) => Promise<boolean>;
  rename: (vaultId: string, from: string, to: string) => Promise<void>;
}

const columns = {
  id: note.id,
  folderId: note.folderId,
  content: note.content,
  properties: note.properties,
};

function withRenamedTag(properties: NoteProperty[], from: string, to: string) {
  return properties.map((property) => {
    if (property.type !== "tags") {
      return property;
    }
    return {
      ...property,
      value: uniqueTags(property.value.map((tag) => renamedTag(tag, from, to))),
    };
  });
}

export function createTagsRepository(db: Database): TagsRepository {
  const canHaveTags = (vaultId: string) =>
    and(
      eq(note.vaultId, vaultId),
      sql`(${note.content} ~ ${String.raw`(^|\s)#[^\s#]`} or ${note.properties} <> '[]'::jsonb)`,
    );
  const read = <Row extends { properties: unknown }>(row: Row) => ({
    ...row,
    properties: notePropertiesSchema.parse(row.properties),
  });

  return {
    list: async (vaultId) =>
      (await db.select(columns).from(note).where(canHaveTags(vaultId)).orderBy(note.createdAt)).map(
        read,
      ),
    saveProperties: async (vaultId, id, { properties, before }, userId) => {
      const saved = await db
        .update(note)
        .set({ properties, updatedById: userId, updatedAt: new Date() })
        .where(
          and(
            eq(note.vaultId, vaultId),
            eq(note.id, id),
            sql`${note.properties} = ${JSON.stringify(before)}::jsonb`,
          ),
        )
        .returning({ id: note.id });
      return saved.length > 0;
    },
    rename: (vaultId, from, to) =>
      db.transaction(async (tx) => {
        const rows = await tx.select(columns).from(note).where(canHaveTags(vaultId)).for("update");
        for (const { id, content, properties } of rows.map(read)) {
          const next = {
            content: renameTagIn(content, from, to),
            properties: withRenamedTag(properties, from, to),
          };
          if (JSON.stringify(next) === JSON.stringify({ content, properties })) {
            continue;
          }
          const steps = Number(next.content !== content);
          await tx
            .update(note)
            .set({ ...next, version: sql`${note.version} + ${steps}`, updatedAt: note.updatedAt })
            .where(eq(note.id, id));
        }
      }),
  };
}
