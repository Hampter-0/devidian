import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { storedFile } from "./attachment.js";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { team } from "./team.js";

// Holds the notes of one person, project or team, or of the whole company; made when it is first opened.
export const vault = pgTable(
  "vault",
  {
    id: id(),
    ownerId: uuid()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    projectId: uuid()
      .unique()
      .references(() => project.id, { onDelete: "cascade" }),
    teamId: uuid()
      .unique()
      .references(() => team.id, { onDelete: "cascade" }),
    isCompany: boolean().notNull().default(false),
    templatesFolderId: uuid().references((): AnyPgColumn => vaultFolder.id, {
      onDelete: "set null",
    }),
    dailyFolderId: uuid().references((): AnyPgColumn => vaultFolder.id, { onDelete: "set null" }),
    dailyTemplateId: uuid().references((): AnyPgColumn => note.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("vault_one_company")
      .on(table.isCompany)
      .where(sql`${table.isCompany}`),
    check(
      "vault_one_home",
      sql`num_nonnulls(${table.ownerId}, ${table.projectId}, ${table.teamId}) + ${table.isCompany}::int = 1`,
    ),
  ],
);

export const vaultFolder = pgTable(
  "vault_folder",
  {
    id: id(),
    vaultId: uuid()
      .notNull()
      .references(() => vault.id, { onDelete: "cascade" }),
    parentId: uuid().references((): AnyPgColumn => vaultFolder.id, { onDelete: "cascade" }),
    name: text().notNull(),
    ...timestamps(),
  },
  (table) => [index().on(table.vaultId), index().on(table.parentId)],
);

export const note = pgTable(
  "note",
  {
    id: id(),
    vaultId: uuid()
      .notNull()
      .references(() => vault.id, { onDelete: "cascade" }),
    folderId: uuid().references(() => vaultFolder.id, { onDelete: "cascade" }),
    title: text().notNull(),
    // Markdown.
    content: text().notNull().default(""),
    // Matches notePropertiesSchema in @devidian/shared.
    properties: jsonb().notNull().default([]),
    version: integer().notNull().default(1),
    // Matches canvasSchema in @devidian/shared; empty until someone draws something.
    canvas: jsonb(),
    canvasVersion: integer().notNull().default(1),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    updatedById: uuid().references(() => user.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [
    // Links go by title, so a vault has each one once.
    uniqueIndex("note_title_unique").on(table.vaultId, sql`lower(${table.title})`),
    index().on(table.folderId),
  ],
);

// A note as it was before someone went on with it.
export const noteVersion = pgTable(
  "note_version",
  {
    id: id(),
    noteId: uuid()
      .notNull()
      .references(() => note.id, { onDelete: "cascade" }),
    content: text().notNull(),
    canvas: jsonb(),
    // Who changed it last by then, and when.
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    savedAt: timestamp({ withTimezone: true }).notNull(),
    keptAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.noteId, table.keptAt), index().on(table.keptAt)],
);

// A file in the texts of a vault. Notes in it can share one, so it belongs to the vault.
export const vaultFile = pgTable(
  "vault_file",
  {
    id: id(),
    vaultId: uuid()
      .notNull()
      .references(() => vault.id, { onDelete: "cascade" }),
    fileId: uuid()
      .notNull()
      .references(() => storedFile.id),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    name: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    // When it was first seen without a note that shows it.
    unusedSince: timestamp({ withTimezone: true }),
  },
  (table) => [index().on(table.vaultId), index().on(table.fileId)],
);
