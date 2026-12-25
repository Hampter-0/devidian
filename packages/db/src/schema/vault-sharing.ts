import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { team } from "./team.js";
import { note, vault, vaultFolder } from "./vault.js";

// Matches shareLevelSchema in @devidian/shared.
export const shareLevel = pgEnum("share_level", ["viewer", "commenter", "editor"]);

// Lets a person or team in who doesn't belong to the vault. Without a folder or note it is about
// the whole vault.
export const vaultShare = pgTable(
  "vault_share",
  {
    id: id(),
    vaultId: uuid()
      .notNull()
      .references(() => vault.id, { onDelete: "cascade" }),
    folderId: uuid().references(() => vaultFolder.id, { onDelete: "cascade" }),
    noteId: uuid().references(() => note.id, { onDelete: "cascade" }),
    userId: uuid().references(() => user.id, { onDelete: "cascade" }),
    teamId: uuid().references(() => team.id, { onDelete: "cascade" }),
    level: shareLevel().notNull(),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [
    unique("vault_share_once")
      .on(table.vaultId, table.folderId, table.noteId, table.userId, table.teamId)
      .nullsNotDistinct(),
    index().on(table.userId),
    index().on(table.teamId),
    check("vault_share_one_target", sql`num_nonnulls(${table.folderId}, ${table.noteId}) <= 1`),
    check("vault_share_one_reader", sql`num_nonnulls(${table.userId}, ${table.teamId}) = 1`),
  ],
);

export const noteComment = pgTable(
  "note_comment",
  {
    id: id(),
    noteId: uuid()
      .notNull()
      .references(() => note.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    // Markdown.
    text: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp({ withTimezone: true }),
    // Where on the canvas it is; matches commentSpotSchema in @devidian/shared.
    spot: jsonb(),
    replyToId: uuid().references((): AnyPgColumn => noteComment.id, { onDelete: "cascade" }),
    resolvedAt: timestamp({ withTimezone: true }),
  },
  (table) => [index().on(table.noteId, table.createdAt), index().on(table.replyToId)],
);
